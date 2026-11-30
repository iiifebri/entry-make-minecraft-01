// Keyboard and mouse, gathered once per frame: a movement axis, an edge-triggered jump, aim in
// canvas pixels, queued clicks, hotbar picks, and the restart/pause requests.
import { CANVAS_W, CANVAS_H } from './config.js';

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.held = new Set();
    this.axis = 0;
    this.jump = false;
    this.clicks = [];
    this.mouse = { x: CANVAS_W / 2, y: CANVAS_H / 2, inside: false };
    this.wantSlot = 0;
    this.wantRestart = false;
    this.wantPause = false;
    this.anyKey = false;
    this.attach();
  }

  point(event) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = rect.width > 0 ? CANVAS_W / rect.width : 1;
    const sy = rect.height > 0 ? CANVAS_H / rect.height : 1;
    this.mouse.x = (event.clientX - rect.left) * sx;
    this.mouse.y = (event.clientY - rect.top) * sy;
    this.mouse.inside = this.mouse.x >= 0 && this.mouse.y >= 0 && this.mouse.x <= CANVAS_W && this.mouse.y <= CANVAS_H;
  }

  attach() {
    window.addEventListener('keydown', (event) => {
      const key = event.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
      if (!this.held.has(key)) {
        if (key === 'w' || key === ' ' || key === 'arrowup') this.jump = true;
        if (key === 'r') this.wantRestart = true;
        if (key === 'escape' || key === 'p') this.wantPause = true;
        if (key === '1' || key === '2' || key === '3') this.wantSlot = Number(key);
      }
      this.held.add(key);
      this.anyKey = true;
    });
    window.addEventListener('keyup', (event) => {
      this.held.delete(event.key.toLowerCase());
    });
    window.addEventListener('blur', () => this.held.clear());
    this.canvas.addEventListener('mousemove', (event) => this.point(event));
    this.canvas.addEventListener('mousedown', (event) => {
      event.preventDefault();
      this.point(event);
      this.clicks.push({ button: event.button, x: this.mouse.x, y: this.mouse.y });
      this.anyKey = true;
    });
    this.canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  sample() {
    const left = this.held.has('a') || this.held.has('arrowleft');
    const right = this.held.has('d') || this.held.has('arrowright');
    this.axis = (right ? 1 : 0) - (left ? 1 : 0);
  }

  takeClicks() {
    const out = this.clicks;
    this.clicks = [];
    return out;
  }

  // Called by the game once it has read the one-frame flags, so a press is never lost or repeated.
  clearEdges() {
    this.jump = false;
    this.wantRestart = false;
    this.wantPause = false;
    this.wantSlot = 0;
  }
}
