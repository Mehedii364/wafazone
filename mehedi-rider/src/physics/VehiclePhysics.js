import * as THREE from 'three';
import { CONFIG } from '../config.js';

/**
 * Fixed-timestep arcade-sim vehicle physics controller.
 * Forward convention: +Z in car local space, right = -X, up = +Y.
 */
export class VehiclePhysics {
  constructor(track) {
    this.track = track;
    this.cfg = CONFIG.vehicle;

    this.state = {
      position: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
      yaw: 0,
      pitch: 0,
      steerAngle: 0,
      forwardSpeed: 0,
      lateralSpeed: 0,
      bodyPitch: 0,
      bodyRoll: 0,
      nitro: this.cfg.nitroMax,
      boosting: false,
      braking: false,
      handbrake: false,
      headlightsOn: false,
      drifting: false,
      offroad: false,
      gear: 'N',
      rpm: 0.14,
      trackIndex: 0,
      progress: 0,
      lap: 1,
      lastProgress: 0,
      lapTime: 0,
      bestLap: null,
      collisionPulse: 0,
      surfaceLabel: 'ASPHALT'
    };

    this.reset();
  }

  reset() {
    const startSample = this.track.getSampleAtDistance(this.cfg.startOffset);
    const s = this.state;
    s.position.copy(startSample.point).addScaledVector(startSample.right, this.cfg.startLane);
    s.velocity.set(0, 0, 0);
    s.yaw = Math.atan2(startSample.flatTangent.x, startSample.flatTangent.z);
    s.pitch = -startSample.slope;
    s.steerAngle = 0;
    s.forwardSpeed = 0;
    s.lateralSpeed = 0;
    s.bodyPitch = 0;
    s.bodyRoll = 0;
    s.nitro = this.cfg.nitroMax;
    s.boosting = false;
    s.braking = false;
    s.handbrake = false;
    s.drifting = false;
    s.offroad = false;
    s.gear = '1';
    s.rpm = 0.14;
    s.trackIndex = startSample.index;
    s.progress = startSample.t;
    s.lastProgress = startSample.t;
    s.collisionPulse = 0;
  }

  step(input, dt) {
    const s = this.state;
    const cfg = this.cfg;
    s.collisionPulse = Math.max(0, s.collisionPulse - dt * 3.5);
    s.lapTime += dt;

    // 1. Track surface & height lookup
    const trackInfo = this.track.queryPosition(s.position.x, s.position.z, s.trackIndex);
    s.trackIndex = trackInfo.index;
    s.progress = trackInfo.progress;

    const halfRoad = this.track.roadWidth / 2;
    s.offroad = trackInfo.distanceFromCenter > halfRoad + 0.55;
    s.surfaceLabel = s.offroad ? 'SHOULDER' : 'ASPHALT';

    // Lap detection (crossing 0.9 -> 0.1 forward)
    if (s.lastProgress > 0.85 && s.progress < 0.15 && s.forwardSpeed > 2) {
      if (s.lapTime > 12) {
        if (s.bestLap === null || s.lapTime < s.bestLap) {
          s.bestLap = s.lapTime;
        }
        s.lap += 1;
        s.lapTime = 0;
      }
    }
    s.lastProgress = s.progress;

    // 2. Smooth steering input (Left = +1 increases yaw, Right = -1 decreases yaw)
    const steerInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    const speedFactor = THREE.MathUtils.clamp(Math.abs(s.forwardSpeed) / 55, 0, 1);
    const maxAngleAtSpeed = cfg.maxSteerAngle * THREE.MathUtils.lerp(1.0, 0.42, speedFactor);
    const targetSteer = steerInput * maxAngleAtSpeed;
    const rate = steerInput !== 0 ? cfg.steerSpeed : cfg.steerReturnSpeed;
    s.steerAngle = THREE.MathUtils.lerp(s.steerAngle, targetSteer, Math.min(1, rate * dt));

    // 3. Decompose velocity into car local frame
    const fwdX = Math.sin(s.yaw);
    const fwdZ = Math.cos(s.yaw);
    const rightX = -Math.cos(s.yaw);
    const rightZ = Math.sin(s.yaw);

    let vFwd = s.velocity.x * fwdX + s.velocity.z * fwdZ;
    let vLat = s.velocity.x * rightX + s.velocity.z * rightZ;

    // 4. Longitudinal forces (Throttle, Brake, Reverse, Nitro)
    const wantsBoost = input.boost && input.throttle && s.nitro > 1;
    s.boosting = wantsBoost;
    if (wantsBoost) {
      s.nitro = Math.max(0, s.nitro - cfg.nitroDrain * dt);
    } else {
      s.nitro = Math.min(cfg.nitroMax, s.nitro + cfg.nitroRegen * dt);
    }

    s.handbrake = input.handbrake;
    s.braking = input.brake && vFwd > 1.2;

    const prevVFwd = vFwd;
    const maxFwd = wantsBoost ? cfg.boostMaxSpeed : cfg.maxSpeed;
    const accel = wantsBoost ? cfg.boostAccel : cfg.accelRate;

    if (input.throttle) {
      if (vFwd < -0.5) {
        vFwd += cfg.brakeDecel * dt;
      } else {
        // Taper acceleration slightly toward top speed
        const topRatio = THREE.MathUtils.clamp(vFwd / maxFwd, 0, 1);
        vFwd += accel * (1 - topRatio * 0.45) * dt;
      }
    } else if (input.brake) {
      if (vFwd > 0.5) {
        vFwd -= cfg.brakeDecel * dt;
      } else {
        vFwd -= cfg.accelRate * 0.65 * dt;
      }
    } else {
      // Natural coasting drag
      const drag = cfg.coastDrag + vFwd * vFwd * cfg.aeroDrag;
      if (Math.abs(vFwd) <= drag * dt) {
        vFwd = 0;
      } else {
        vFwd -= Math.sign(vFwd) * drag * dt;
      }
    }

    if (input.handbrake) {
      const hb = cfg.handbrakeDecel * dt;
      if (Math.abs(vFwd) <= hb) vFwd = 0;
      else vFwd -= Math.sign(vFwd) * hb;
    }

    if (s.offroad) {
      const extra = cfg.offroadDrag * dt;
      if (Math.abs(vFwd) > 10) vFwd -= Math.sign(vFwd) * Math.min(extra, Math.abs(vFwd) - 10);
    }

    vFwd = THREE.MathUtils.clamp(vFwd, -cfg.maxReverseSpeed, maxFwd);

    // 5. Steering yaw update (scales down smoothly at near-zero speed)
    const dirSign = vFwd >= -0.05 ? 1 : -1;
    const speedTurnRamp = THREE.MathUtils.clamp(Math.abs(vFwd) / 7.5, 0, 1);
    const driftBonus = input.handbrake ? 1.38 : 1.0;
    const yawRate = s.steerAngle * cfg.turnRateBase * speedTurnRamp * driftBonus * dirSign;
    s.yaw += yawRate * dt;

    // 6. Lateral grip & drift slip
    const grip = s.offroad
      ? cfg.gripOffroad
      : input.handbrake
        ? cfg.gripDrift
        : cfg.gripNormal;
    vLat *= Math.exp(-grip * dt);
    s.drifting = (input.handbrake || Math.abs(vLat) > 4.5) && Math.abs(vFwd) > 12;

    // Reconstruct world velocity in updated heading frame
    const nFwdX = Math.sin(s.yaw);
    const nFwdZ = Math.cos(s.yaw);
    const nRightX = -Math.cos(s.yaw);
    const nRightZ = Math.sin(s.yaw);

    s.velocity.set(
      nFwdX * vFwd + nRightX * vLat,
      0,
      nFwdZ * vFwd + nRightZ * vLat
    );
    s.forwardSpeed = vFwd;
    s.lateralSpeed = vLat;

    // 7. Integrate position
    s.position.x += s.velocity.x * dt;
    s.position.z += s.velocity.z * dt;

    // 8. Guardrail boundary collision & smooth slide response
    const maxLat = this.track.guardrailOffset - 1.35;
    const afterInfo = this.track.queryPosition(s.position.x, s.position.z, s.trackIndex);
    if (Math.abs(afterInfo.lateralOffset) > maxLat) {
      const sign = Math.sign(afterInfo.lateralOffset);
      const excess = Math.abs(afterInfo.lateralOffset) - maxLat;
      s.position.x -= afterInfo.right.x * sign * excess;
      s.position.z -= afterInfo.right.z * sign * excess;

      // Remove outward normal velocity component and add gentle scrape damping
      const outDot = s.velocity.x * afterInfo.right.x * sign + s.velocity.z * afterInfo.right.z * sign;
      if (outDot > 0) {
        s.velocity.x -= afterInfo.right.x * sign * outDot * 1.35;
        s.velocity.z -= afterInfo.right.z * sign * outDot * 1.35;
        s.velocity.multiplyScalar(0.88);
        if (outDot > 3.5) {
          s.collisionPulse = Math.min(1, outDot / 18);
        }
      }
      s.trackIndex = afterInfo.index;
    }

    // Smooth ground height & slope pitch (negative X rotation lifts +Z nose!)
    s.position.y = THREE.MathUtils.lerp(s.position.y, afterInfo.roadHeight, Math.min(1, 18 * dt));
    const facingDot = nFwdX * afterInfo.tangent.x + nFwdZ * afterInfo.tangent.z;
    const targetPitch = -afterInfo.roadSlope * facingDot;
    s.pitch = THREE.MathUtils.lerp(s.pitch, targetPitch, Math.min(1, 10 * dt));

    // 9. Suspension visual juice (squat/dive + corner roll)
    const longAccel = (vFwd - prevVFwd) / Math.max(dt, 0.001);
    const targetBodyPitch = THREE.MathUtils.clamp(-longAccel * 0.0019, -0.06, 0.06);
    const targetBodyRoll = THREE.MathUtils.clamp(yawRate * Math.min(Math.abs(vFwd) / 28, 1) * 0.07, -0.09, 0.09);
    s.bodyPitch = THREE.MathUtils.lerp(s.bodyPitch, targetBodyPitch, Math.min(1, 9 * dt));
    s.bodyRoll = THREE.MathUtils.lerp(s.bodyRoll, targetBodyRoll, Math.min(1, 9 * dt));

    // 10. Gear & RPM computation for HUD + Web Audio
    const absSpeed = Math.abs(vFwd);
    if (vFwd < -0.5) {
      s.gear = 'R';
      s.rpm = THREE.MathUtils.clamp(0.18 + absSpeed / 22, 0.18, 0.92);
    } else if (absSpeed < 0.6) {
      s.gear = '1';
      s.rpm = input.throttle ? 0.35 : 0.14;
    } else {
      let prevMax = 0;
      let chosen = CONFIG.gearRatios[CONFIG.gearRatios.length - 1];
      for (const g of CONFIG.gearRatios) {
        if (absSpeed <= g.maxSpeed) {
          chosen = g;
          break;
        }
        prevMax = g.maxSpeed;
      }
      s.gear = chosen.gear;
      const span = Math.max(chosen.maxSpeed - prevMax, 1);
      s.rpm = THREE.MathUtils.clamp(0.28 + ((absSpeed - prevMax) / span) * 0.68, 0.25, 0.99);
    }
  }
}
