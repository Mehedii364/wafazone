/**
 * Minimal automotive HUD & live circuit minimap renderer.
 * Displays speed, RPM bar, gear, nitro meter, lap timer, surface badge,
 * camera/time/audio/reset controls, and responsive mobile touch controls.
 */
export class HUD {
  constructor(track, callbacks) {
    this.track = track;
    this.callbacks = callbacks;

    this.elSpeed = document.getElementById('hud-speed');
    this.elGear = document.getElementById('hud-gear');
    this.elRpmFill = document.getElementById('hud-rpm-fill');
    this.elNitroFill = document.getElementById('hud-nitro-fill');
    this.elLap = document.getElementById('hud-lap');
    this.elTime = document.getElementById('hud-time');
    this.elSurface = document.getElementById('hud-surface');
    this.elDriftBadge = document.getElementById('hud-drift');
    this.elCameraBtn = document.getElementById('btn-camera');
    this.elTimeBtn = document.getElementById('btn-time');
    this.elLightsBtn = document.getElementById('btn-lights');
    this.elMuteBtn = document.getElementById('btn-mute');
    this.elResetBtn = document.getElementById('btn-reset');
    this.minimap = document.getElementById('hud-minimap');
    this.mctx = this.minimap.getContext('2d');

    this._bindButtons();
    this._bindTouchPads();
    this._prepareMinimapTrack();
  }

  _bindButtons() {
    this.elCameraBtn.addEventListener('click', () => this.callbacks.onCameraCycle?.());
    this.elTimeBtn.addEventListener('click', () => this.callbacks.onCycleTime?.());
    this.elLightsBtn.addEventListener('click', () => this.callbacks.onToggleLights?.());
    this.elMuteBtn.addEventListener('click', () => this.callbacks.onToggleMute?.());
    this.elResetBtn.addEventListener('click', () => this.callbacks.onReset?.());
  }

  _bindTouchPads() {
    const buttons = document.querySelectorAll('[data-touch-control]');
    buttons.forEach((btn) => {
      const action = btn.dataset.touchControl;
      const on = (e) => {
        e.preventDefault();
        btn.classList.add('active');
        this.callbacks.onTouch?.(action, true);
      };
      const off = (e) => {
        e.preventDefault();
        btn.classList.remove('active');
        this.callbacks.onTouch?.(action, false);
      };
      btn.addEventListener('pointerdown', on);
      btn.addEventListener('pointerup', off);
      btn.addEventListener('pointercancel', off);
      btn.addEventListener('pointerleave', off);
    });
  }

  _prepareMinimapTrack() {
    const b = this.track.bounds;
    const pad = 16;
    const w = this.minimap.width - pad * 2;
    const h = this.minimap.height - pad * 2;
    const spanX = Math.max(b.maxX - b.minX, 1);
    const spanZ = Math.max(b.maxZ - b.minZ, 1);
    const scale = Math.min(w / spanX, h / spanZ);
    const offsetX = (this.minimap.width - spanX * scale) / 2;
    const offsetY = (this.minimap.height - spanZ * scale) / 2;

    this.mapProject = (x, z) => ({
      px: offsetX + (x - b.minX) * scale,
      py: offsetY + (z - b.minZ) * scale
    });
  }

  setCameraLabel(mode) {
    this.elCameraBtn.textContent = `CAM: ${mode.toUpperCase()}`;
  }

  setTimeLabel(label) {
    this.elTimeBtn.textContent = label.toUpperCase();
  }

  setLightsState(on) {
    this.elLightsBtn.classList.toggle('is-on', on);
    this.elLightsBtn.textContent = on ? 'LIGHTS ON' : 'LIGHTS';
  }

  setMutedState(muted) {
    this.elMuteBtn.classList.toggle('is-muted', muted);
    this.elMuteBtn.textContent = muted ? 'AUDIO OFF' : 'AUDIO ON';
  }

  _formatTime(sec) {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`;
  }

  update(state) {
    const kmh = Math.round(Math.abs(state.forwardSpeed) * 3.6);
    this.elSpeed.textContent = String(kmh).padStart(3, '0');
    this.elGear.textContent = state.gear;
    this.elRpmFill.style.width = `${Math.round(state.rpm * 100)}%`;
    this.elRpmFill.classList.toggle('redline', state.rpm > 0.84);
    this.elNitroFill.style.width = `${Math.round(state.nitro)}%`;
    this.elLap.textContent = `LAP ${state.lap}`;
    this.elTime.textContent = this._formatTime(state.lapTime);
    this.elSurface.textContent = state.surfaceLabel;
    this.elSurface.classList.toggle('offroad', state.offroad);
    this.elDriftBadge.classList.toggle('visible', state.drifting || state.boosting);
    this.elDriftBadge.textContent = state.boosting ? 'NITRO' : 'DRIFT';
    this.elDriftBadge.classList.toggle('nitro', state.boosting);

    this._drawMinimap(state);
  }

  _drawMinimap(state) {
    const ctx = this.mctx;
    const w = this.minimap.width;
    const h = this.minimap.height;
    ctx.clearRect(0, 0, w, h);

    // Track outline
    ctx.beginPath();
    this.track.samples.forEach((s, idx) => {
      const { px, py } = this.mapProject(s.point.x, s.point.z);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.strokeStyle = 'rgba(148,163,184,0.72)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Start line marker
    const start = this.track.getSampleAtDistance(12);
    const sp = this.mapProject(start.point.x, start.point.z);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(sp.px, sp.py, 3.6, 0, Math.PI * 2);
    ctx.fill();

    // Player marker with directional heading arrow
    const p = this.mapProject(state.position.x, state.position.z);
    const angle = Math.atan2(Math.cos(state.yaw), Math.sin(state.yaw));
    ctx.save();
    ctx.translate(p.px, p.py);
    ctx.rotate(angle);
    ctx.fillStyle = '#f43f5e';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(7.5, 0);
    ctx.lineTo(-5, -4.8);
    ctx.lineTo(-2.5, 0);
    ctx.lineTo(-5, 4.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
