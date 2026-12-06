/**
 * Unified Keyboard + Mouse + Touch/Virtual input handler with per-frame "justPressed" tracking.
 */

export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keysDown = new Set();
    this.virtualDown = new Set();
    this.justPressed = new Set();
    this.mouse = {
      screenX: 0,
      screenY: 0,
      logicalX: 640,
      logicalY: 360,
      down: false,
      justClicked: false,
    };

    this._onKeyDown = (e) => {
      const code = e.code;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
        if (document.activeElement === document.body || document.activeElement === this.canvas) {
          e.preventDefault();
        }
      }
      if (!this.keysDown.has(code) && !this.virtualDown.has(code)) {
        this.justPressed.add(code);
      }
      this.keysDown.add(code);
    };

    this._onKeyUp = (e) => {
      this.keysDown.delete(e.code);
    };

    this._onBlur = () => {
      this.keysDown.clear();
      this.virtualDown.clear();
      this.justPressed.clear();
      this.mouse.down = false;
    };

    this._onPointerMove = (e) => {
      this._updateMouseCoords(e);
    };

    this._onPointerDown = (e) => {
      this._updateMouseCoords(e);
      if (e.button === 0 || e.pointerType !== 'mouse') {
        this.mouse.down = true;
        this.mouse.justClicked = true;
      }
    };

    this._onPointerUp = () => {
      this.mouse.down = false;
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    if (canvas) {
      canvas.addEventListener('pointermove', this._onPointerMove);
      canvas.addEventListener('pointerdown', this._onPointerDown);
      window.addEventListener('pointerup', this._onPointerUp);
      window.addEventListener('pointercancel', this._onPointerUp);
    }
  }

  setVirtualKey(code, pressed) {
    if (pressed) {
      if (!this.keysDown.has(code) && !this.virtualDown.has(code)) {
        this.justPressed.add(code);
      }
      this.virtualDown.add(code);
    } else {
      this.virtualDown.delete(code);
    }
  }

  clearVirtualKeys() {
    this.virtualDown.clear();
  }

  _updateMouseCoords(e) {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.mouse.screenX = e.clientX - rect.left;
    this.mouse.screenY = e.clientY - rect.top;
    this.mouse.logicalX = (this.mouse.screenX / rect.width) * 1280;
    this.mouse.logicalY = (this.mouse.screenY / rect.height) * 720;
  }

  isDown(codes) {
    for (const c of codes) {
      if (this.keysDown.has(c) || this.virtualDown.has(c)) return true;
    }
    return false;
  }

  wasPressed(codes) {
    for (const c of codes) {
      if (this.justPressed.has(c)) return true;
    }
    return false;
  }

  endFrame() {
    this.justPressed.clear();
    this.mouse.justClicked = false;
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
    if (this.canvas) {
      this.canvas.removeEventListener('pointermove', this._onPointerMove);
      this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    }
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
  }
}
