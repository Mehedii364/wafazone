/**
 * Zero-asset procedural Web Audio engine synthesizer:
 * - RPM-mapped dual-oscillator engine hum
 * - Filtered white-noise tire screech on drift/hard brake
 * - Nitro boost shimmer
 * - Dual-tone car horn
 * - Guardrail impact thud
 */
export class EngineAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ready = false;
    this.hornActive = false;
    this.lastCrashAt = 0;
  }

  unlock() {
    if (this.ready) {
      if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.28;
    this.master.connect(this.ctx.destination);

    // Engine oscillator pair
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 320;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.08;
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.master);

    this.osc1 = this.ctx.createOscillator();
    this.osc1.type = 'sawtooth';
    this.osc1.frequency.value = 62;
    this.osc1.connect(this.engineFilter);
    this.osc1.start();

    this.osc2 = this.ctx.createOscillator();
    this.osc2.type = 'triangle';
    this.osc2.frequency.value = 124;
    this.osc2.connect(this.engineFilter);
    this.osc2.start();

    // Tire screech noise buffer
    const bufSize = this.ctx.sampleRate * 1.5;
    const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

    this.screechSource = this.ctx.createBufferSource();
    this.screechSource.buffer = buffer;
    this.screechSource.loop = true;

    this.screechFilter = this.ctx.createBiquadFilter();
    this.screechFilter.type = 'bandpass';
    this.screechFilter.frequency.value = 1450;
    this.screechFilter.Q.value = 4.2;

    this.screechGain = this.ctx.createGain();
    this.screechGain.gain.value = 0;
    this.screechSource.connect(this.screechFilter);
    this.screechFilter.connect(this.screechGain);
    this.screechGain.connect(this.master);
    this.screechSource.start();

    // Horn dual-tone oscillator (gated)
    this.hornGain = this.ctx.createGain();
    this.hornGain.gain.value = 0;
    this.hornGain.connect(this.master);
    this.hornOscA = this.ctx.createOscillator();
    this.hornOscB = this.ctx.createOscillator();
    this.hornOscA.frequency.value = 420;
    this.hornOscB.frequency.value = 515;
    this.hornOscA.connect(this.hornGain);
    this.hornOscB.connect(this.hornGain);
    this.hornOscA.start();
    this.hornOscB.start();

    this.ready = true;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.28, this.ctx.currentTime, 0.04);
    }
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  setHorn(active) {
    this.hornActive = active;
    if (!this.ready) return;
    this.hornGain.gain.setTargetAtTime(active ? 0.24 : 0, this.ctx.currentTime, 0.025);
  }

  update(state) {
    if (!this.ready || this.muted) return;
    const now = this.ctx.currentTime;

    const baseFreq = 52 + state.rpm * 145 + (state.boosting ? 28 : 0);
    this.osc1.frequency.setTargetAtTime(baseFreq, now, 0.05);
    this.osc2.frequency.setTargetAtTime(baseFreq * 1.98, now, 0.05);
    this.engineFilter.frequency.setTargetAtTime(240 + state.rpm * 880 + (state.boosting ? 450 : 0), now, 0.06);
    this.engineGain.gain.setTargetAtTime(0.08 + state.rpm * 0.14, now, 0.05);

    const screechAmt = state.drifting ? Math.min(0.22, Math.abs(state.lateralSpeed) * 0.03 + 0.06) : 0;
    this.screechGain.gain.setTargetAtTime(screechAmt, now, 0.04);

    if (state.collisionPulse > 0.35 && performance.now() - this.lastCrashAt > 260) {
      this.lastCrashAt = performance.now();
      this._playImpact(state.collisionPulse);
    }
  }

  _playImpact(intensity) {
    if (!this.ready) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.18);
    g.gain.setValueAtTime(Math.min(0.45, intensity * 0.45), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.24);
  }
}
