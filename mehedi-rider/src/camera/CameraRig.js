import * as THREE from 'three';
import { CONFIG } from '../config.js';

/**
 * Multi-mode driving camera rig:
 * - chase: classic dynamic third-person follow camera
 * - close: tight action follow camera
 * - hood: low bonnet/driver forward view
 * - orbit: drag-to-orbit inspection camera around the vehicle
 */
export class CameraRig {
  constructor(camera, domElement) {
    this.camera = camera;
    this.modes = CONFIG.camera.modes;
    this.modeIndex = this.modes.indexOf(CONFIG.camera.defaultMode);
    this.currentPos = new THREE.Vector3(0, 6, -12);
    this.currentLook = new THREE.Vector3(0, 1.5, 4);
    this.initialized = false;

    this.orbitYaw = 0.55;
    this.orbitPitch = 0.34;
    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;

    // Bind pointer drag for Orbit camera inspection
    domElement.addEventListener('pointerdown', (e) => {
      if (e.target !== domElement) return;
      this.dragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    });
    window.addEventListener('pointermove', (e) => {
      if (!this.dragging || this.mode !== 'orbit') return;
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.orbitYaw -= dx * CONFIG.camera.orbit.sensitivity;
      this.orbitPitch = THREE.MathUtils.clamp(
        this.orbitPitch + dy * CONFIG.camera.orbit.sensitivity,
        0.08,
        1.15
      );
    });
    window.addEventListener('pointerup', () => {
      this.dragging = false;
    });
  }

  get mode() {
    return this.modes[this.modeIndex];
  }

  cycleMode() {
    this.modeIndex = (this.modeIndex + 1) % this.modes.length;
    return this.mode;
  }

  setMode(modeName) {
    const idx = this.modes.indexOf(modeName);
    if (idx >= 0) this.modeIndex = idx;
  }

  update(state, dt) {
    const fwd = new THREE.Vector3(Math.sin(state.yaw), 0, Math.cos(state.yaw));
    const speedRatio = THREE.MathUtils.clamp(Math.abs(state.forwardSpeed) / CONFIG.vehicle.maxSpeed, 0, 1);

    const desiredPos = new THREE.Vector3();
    const desiredLook = new THREE.Vector3();

    if (this.mode === 'hood') {
      const cfg = CONFIG.camera.hood;
      desiredPos.copy(state.position)
        .addScaledVector(fwd, cfg.forward)
        .add(new THREE.Vector3(0, cfg.height, 0));
      desiredLook.copy(state.position)
        .addScaledVector(fwd, cfg.lookAhead)
        .add(new THREE.Vector3(0, cfg.lookHeight - state.pitch * 18, 0));
      this.currentPos.copy(desiredPos);
      this.currentLook.copy(desiredLook);
    } else if (this.mode === 'orbit') {
      const cfg = CONFIG.camera.orbit;
      const dist = cfg.distance;
      const angle = state.yaw + Math.PI + this.orbitYaw;
      desiredPos.set(
        state.position.x + Math.sin(angle) * Math.cos(this.orbitPitch) * dist,
        state.position.y + Math.sin(this.orbitPitch) * dist + 1.1,
        state.position.z + Math.cos(angle) * Math.cos(this.orbitPitch) * dist
      );
      desiredLook.copy(state.position).add(new THREE.Vector3(0, 1.1, 0));
      const lerp = 1 - Math.exp(-8 * dt);
      this.currentPos.lerp(desiredPos, lerp);
      this.currentLook.lerp(desiredLook, lerp);
    } else {
      const cfg = this.mode === 'close' ? CONFIG.camera.close : CONFIG.camera.chase;
      const dynamicDist = cfg.distance + speedRatio * 1.45 + (state.boosting ? 0.8 : 0);
      desiredPos.copy(state.position)
        .addScaledVector(fwd, -dynamicDist)
        .add(new THREE.Vector3(0, cfg.height, 0));
      desiredLook.copy(state.position)
        .addScaledVector(fwd, cfg.lookAhead)
        .add(new THREE.Vector3(0, cfg.lookHeight, 0));

      if (!this.initialized) {
        this.currentPos.copy(desiredPos);
        this.currentLook.copy(desiredLook);
        this.initialized = true;
      } else {
        const posAlpha = 1 - Math.exp(-cfg.posLerp * dt);
        const lookAlpha = 1 - Math.exp(-cfg.lookLerp * dt);
        this.currentPos.lerp(desiredPos, posAlpha);
        this.currentLook.lerp(desiredLook, lookAlpha);
      }
    }

    // Subtle impact screen shake on guardrail hit
    if (state.collisionPulse > 0.02) {
      const amp = state.collisionPulse * 0.28;
      this.camera.position.set(
        this.currentPos.x + (Math.random() - 0.5) * amp,
        this.currentPos.y + (Math.random() - 0.5) * amp,
        this.currentPos.z + (Math.random() - 0.5) * amp
      );
    } else {
      this.camera.position.copy(this.currentPos);
    }

    this.camera.lookAt(this.currentLook);

    // Dynamic FOV sensation of speed
    const targetFov = CONFIG.camera.fovBase +
      speedRatio * 11 +
      (state.boosting ? CONFIG.camera.fovMaxBoost - 8 : 0);
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, 5.5 * dt));
    this.camera.updateProjectionMatrix();
  }

  snapBehind(state) {
    this.initialized = false;
    this.update(state, 1 / 60);
  }
}
