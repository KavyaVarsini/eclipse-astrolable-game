/**
 * Unified Keyboard + Mouse input handler with per-frame "justPressed" tracking.
 */

export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keysDown = new Set();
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
      if (!this.keysDown.has(code)) {
        this.justPressed.add(code);
      }
      this.keysDown.add(code);
    };

    this._onKeyUp = (e) => {
      this.keysDown.delete(e.code);
    };

    this._onBlur = () => {
      this.keysDown.clear();
      this.justPressed.clear();
      this.mouse.down = false;
    };

    this._onMouseMove = (e) => {
      this._updateMouseCoords(e);
    };

    this._onMouseDown = (e) => {
      this._updateMouseCoords(e);
      if (e.button === 0) {
        this.mouse.down = true;
        this.mouse.justClicked = true;
      }
    };

    this._onMouseUp = () => {
      this.mouse.down = false;
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    if (canvas) {
      canvas.addEventListener('mousemove', this._onMouseMove);
      canvas.addEventListener('mousedown', this._onMouseDown);
      window.addEventListener('mouseup', this._onMouseUp);
    }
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
      if (this.keysDown.has(c)) return true;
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
      this.canvas.removeEventListener('mousemove', this._onMouseMove);
      this.canvas.removeEventListener('mousedown', this._onMouseDown);
    }
    window.removeEventListener('mouseup', this._onMouseUp);
  }
}
