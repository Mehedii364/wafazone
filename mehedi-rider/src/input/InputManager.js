/**
 * Unified keyboard + touch input manager with one-shot action callbacks.
 */
export class InputManager {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.keys = {
      throttle: false,
      brake: false,
      left: false,
      right: false,
      handbrake: false,
      boost: false,
      horn: false
    };
    this.touch = { ...this.keys };

    this._onKeyDown = (e) => this._handleKey(e, true);
    this._onKeyUp = (e) => this._handleKey(e, false);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', () => this.clearAll());
  }

  _handleKey(e, down) {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }

    if (down && !e.repeat) {
      if (code === 'KeyC') this.callbacks.onCameraCycle?.();
      if (code === 'KeyR') this.callbacks.onReset?.();
      if (code === 'KeyL') this.callbacks.onToggleLights?.();
      if (code === 'KeyT') this.callbacks.onCycleTime?.();
      if (code === 'KeyM') this.callbacks.onToggleMute?.();
      if (code === 'KeyH') this.callbacks.onHorn?.(true);
    }
    if (!down && code === 'KeyH') {
      this.callbacks.onHorn?.(false);
    }

    switch (code) {
      case 'KeyW':
      case 'ArrowUp':
        this.keys.throttle = down;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.keys.brake = down;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.keys.left = down;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.keys.right = down;
        break;
      case 'Space':
        this.keys.handbrake = down;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
      case 'KeyN':
        this.keys.boost = down;
        break;
      case 'KeyH':
        this.keys.horn = down;
        break;
    }
  }

  setTouchState(action, active) {
    if (action in this.touch) {
      this.touch[action] = active;
    }
  }

  clearAll() {
    Object.keys(this.keys).forEach((k) => {
      this.keys[k] = false;
      this.touch[k] = false;
    });
  }

  getState() {
    return {
      throttle: this.keys.throttle || this.touch.throttle,
      brake: this.keys.brake || this.touch.brake,
      left: this.keys.left || this.touch.left,
      right: this.keys.right || this.touch.right,
      handbrake: this.keys.handbrake || this.touch.handbrake,
      boost: this.keys.boost || this.touch.boost,
      horn: this.keys.horn || this.touch.horn
    };
  }
}
