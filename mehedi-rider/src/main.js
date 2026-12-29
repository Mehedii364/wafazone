import { CONFIG } from './config.js';
import { EngineRenderer } from './engine/Renderer.js';
import { Track } from './world/Track.js';
import { WorldBuilder } from './world/WorldBuilder.js';
import { PlayerVehicle } from './vehicles/PlayerVehicle.js';
import { VehiclePhysics } from './physics/VehiclePhysics.js';
import { CameraRig } from './camera/CameraRig.js';
import { InputManager } from './input/InputManager.js';
import { EngineAudio } from './audio/EngineAudio.js';
import { HUD } from './ui/HUD.js';

/**
 * MEHEDI RIDER — Phase 1 Main Bootstrap & Fixed-Timestep Game Loop.
 */
class MehediRiderApp {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.errorBanner = document.getElementById('error-banner');

    try {
      this.engine = new EngineRenderer(this.canvas);
    } catch (err) {
      console.error('Failed to initialize WebGL renderer:', err);
      this.errorBanner.style.display = 'block';
      return;
    }

    this.track = new Track();
    this.world = new WorldBuilder(this.engine.scene, this.track);
    this.vehicle = new PlayerVehicle();
    this.engine.scene.add(this.vehicle.root);

    this.physics = new VehiclePhysics(this.track);
    this.cameraRig = new CameraRig(this.engine.camera, this.canvas);
    this.audio = new EngineAudio();

    this.timePresets = Object.keys(CONFIG.lightingPresets);
    this.timeIndex = 0;
    this.nightFactor = 0;

    const actions = {
      onCameraCycle: () => {
        const mode = this.cameraRig.cycleMode();
        this.hud.setCameraLabel(mode);
      },
      onCycleTime: () => this.cycleTimeOfDay(),
      onToggleLights: () => {
        this.physics.state.headlightsOn = !this.physics.state.headlightsOn;
        this.hud.setLightsState(this.physics.state.headlightsOn);
      },
      onToggleMute: () => {
        this.audio.unlock();
        const muted = this.audio.toggleMute();
        this.hud.setMutedState(muted);
      },
      onReset: () => {
        this.physics.reset();
        this.cameraRig.snapBehind(this.physics.state);
      },
      onHorn: (active) => {
        this.audio.unlock();
        this.audio.setHorn(active);
      },
      onTouch: (action, active) => {
        this.audio.unlock();
        this.input.setTouchState(action, active);
      }
    };

    this.input = new InputManager(actions);
    this.hud = new HUD(this.track, actions);

    // Unlock Web Audio cleanly on first user interaction
    const unlockOnce = () => {
      this.audio.unlock();
      window.removeEventListener('keydown', unlockOnce);
      window.removeEventListener('pointerdown', unlockOnce);
    };
    window.addEventListener('keydown', unlockOnce, { passive: true });
    window.addEventListener('pointerdown', unlockOnce, { passive: true });

    window.addEventListener('resize', () => {
      this.engine.resize(window.innerWidth, window.innerHeight);
    });

    // Expose safe read-only debug handle for automated inspection & Phase 2 tooling
    window.__MEHEDI_RIDER__ = {
      getState: () => ({
        speedKmh: Math.round(this.physics.state.forwardSpeed * 3.6),
        x: Number(this.physics.state.position.x.toFixed(2)),
        y: Number(this.physics.state.position.y.toFixed(2)),
        z: Number(this.physics.state.position.z.toFixed(2)),
        yaw: Number(this.physics.state.yaw.toFixed(3)),
        gear: this.physics.state.gear,
        cameraMode: this.cameraRig.mode,
        timeOfDay: this.timePresets[this.timeIndex],
        surface: this.physics.state.surfaceLabel,
        nitro: Math.round(this.physics.state.nitro)
      }),
      setCamera: (mode) => {
        this.cameraRig.setMode(mode);
        this.hud.setCameraLabel(this.cameraRig.mode);
      },
      setTime: (preset) => this.setTimeOfDay(preset),
      jumpToProgress: (frac) => {
        const s = this.track.getSampleAtDistance(this.track.totalLength * frac);
        this.physics.state.position.copy(s.point).addScaledVector(s.right, 2.5);
        this.physics.state.yaw = Math.atan2(s.flatTangent.x, s.flatTangent.z);
        this.physics.state.pitch = -s.slope;
        this.physics.state.velocity.set(0, 0, 0);
        this.physics.state.forwardSpeed = 0;
        this.physics.state.trackIndex = s.index;
        this.cameraRig.snapBehind(this.physics.state);
      }
    };

    // Initial sync so frame 0 renders perfectly
    this.vehicle.syncFromPhysics(this.physics.state, 0, this.nightFactor, 0);
    this.cameraRig.snapBehind(this.physics.state);
    this.engine.followTarget(this.physics.state.position);
    this.hud.update(this.physics.state);

    // Fixed-timestep physics accumulator
    this.fixedDt = 1 / 60;
    this.accumulator = 0;
    this.lastTime = performance.now();
    this.elapsed = 0;

    requestAnimationFrame((t) => this._loop(t));
  }

  cycleTimeOfDay() {
    this.timeIndex = (this.timeIndex + 1) % this.timePresets.length;
    this.setTimeOfDay(this.timePresets[this.timeIndex]);
  }

  setTimeOfDay(presetName) {
    const idx = this.timePresets.indexOf(presetName);
    if (idx < 0) return;
    this.timeIndex = idx;
    const preset = this.engine.applyPreset(presetName);
    this.nightFactor = preset.nightFactor;
    this.world.setNightFactor(this.nightFactor);
    this.hud.setTimeLabel(preset.label);
  }

  _loop(now) {
    requestAnimationFrame((t) => this._loop(t));

    const frameDt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsed += frameDt;
    this.accumulator += frameDt;

    const inputState = this.input.getState();

    while (this.accumulator >= this.fixedDt) {
      this.physics.step(inputState, this.fixedDt);
      this.accumulator -= this.fixedDt;
    }

    this.vehicle.syncFromPhysics(this.physics.state, frameDt, this.nightFactor, this.elapsed);
    this.cameraRig.update(this.physics.state, frameDt);
    this.engine.followTarget(this.physics.state.position);
    this.audio.update(this.physics.state);
    this.hud.update(this.physics.state);
    this.engine.render();
  }
}

new MehediRiderApp();
