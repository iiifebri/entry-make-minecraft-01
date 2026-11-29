// Keys and mouse. Aim is converted from CSS pixels to the fixed 1280x720 view, so the canvas can be
// any size on screen; actions are edge-triggered and the game drains them once per step.

import { VIEW } from './config.js';

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouse = { x: VIEW.w / 2, y: VIEW.h / 2, left: false, right: false };
    this.pressed = new Set();
    this.digHeld = false;
    this.placeHeld = false;
    this.pointerSeen = false;
    this.bind();
  }

  bind() {
    window.addEventListener('keydown', (event) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (!this.keys.has(key)) this.pressed.add(key);
      this.keys.add(key);
      if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) event.preventDefault();
    });
    window.addEventListener('keyup', (event) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      this.keys.delete(key);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouse.left = false;
      this.mouse.right = false;
    });

    const aim = (event) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.x = ((event.clientX - rect.left) / rect.width) * VIEW.w;
      this.mouse.y = ((event.clientY - rect.top) / rect.height) * VIEW.h;
      this.pointerSeen = true;
    };
    this.canvas.addEventListener('mousemove', aim);
    this.canvas.addEventListener('mousedown', (event) => {
      aim(event);
      if (event.button === 0) {
        this.mouse.left = true;
        this.digHeld = true;
      }
      if (event.button === 2) {
        this.mouse.right = true;
        this.placeHeld = true;
      }
    });
    window.addEventListener('mouseup', (event) => {
      if (event.button === 0) this.mouse.left = false;
      if (event.button === 2) this.mouse.right = false;
    });
    this.canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  /** -1, 0 or 1: screen-left and screen-right, from A/D or the arrows. */
  get moveX() {
    let v = 0;
    if (this.keys.has('a') || this.keys.has('ArrowLeft')) v -= 1;
    if (this.keys.has('d') || this.keys.has('ArrowRight')) v += 1;
    return v;
  }

  /** Whether a key was pressed since the last drain. */
  took(key) {
    if (this.pressed.has(key)) {
      this.pressed.delete(key);
      return true;
    }
    return false;
  }

  jumpPressed() {
    return this.took('w') || this.took('ArrowUp') || this.took(' ');
  }

  /** The mouse actions of this step, then forget them so a press is one action. */
  drainClicks() {
    const dig = this.digHeld;
    const place = this.placeHeld;
    this.digHeld = false;
    this.placeHeld = false;
    return { dig, place };
  }

  endStep() {
    this.pressed.clear();
  }
}
