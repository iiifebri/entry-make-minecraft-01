// The walker. It is always upright on screen, so its world-space box turns with the camera: tall
// when gravity is vertical, wide when gravity is sideways. Movement is screen-relative and every
// step of it goes through cell collision against the current gravity.

import { TUNING } from './config.js';
import { screenAxes } from './gravity.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.face = 1;
    this.stepPhase = 0;
    this.hurtFlash = 0;
  }

  /** World half-extents for a gravity direction: the body keeps its on-screen size. */
  extents(g) {
    const sideways = Math.abs(g.x) > 0.5;
    return sideways
      ? { hx: TUNING.halfTall, hy: TUNING.halfWide }
      : { hx: TUNING.halfWide, hy: TUNING.halfTall };
  }

  respawn(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.coyote = 0;
    this.jumpBuffer = 0;
  }

  /** A jump press is remembered briefly so a press just before landing still fires. */
  pressJump() {
    this.jumpBuffer = 0.14;
  }

  update(dt, world, g, moveX) {
    const axes = screenAxes(g);
    const right = axes.right;
    const { hx, hy } = this.extents(g);

    let alongRight = this.vx * right.x + this.vy * right.y;
    let alongGravity = this.vx * g.x + this.vy * g.y;

    const wish = clamp(moveX, -1, 1) * TUNING.moveSpeed;
    const rate = Math.abs(moveX) > 0.01 ? TUNING.accel : TUNING.friction;
    alongRight += clamp(wish - alongRight, -rate * dt, rate * dt);
    if (Math.abs(moveX) > 0.01) this.face = moveX > 0 ? 1 : -1;

    alongGravity = Math.min(alongGravity + TUNING.gravity * dt, TUNING.maxFall);

    this.coyote = this.onGround ? 0.1 : Math.max(0, this.coyote - dt);
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    if (this.jumpBuffer > 0 && this.coyote > 0) {
      alongGravity = -TUNING.jump;
      this.jumpBuffer = 0;
      this.coyote = 0;
      this.onGround = false;
      this.jumped = true;
    } else {
      this.jumped = false;
    }

    this.vx = right.x * alongRight + g.x * alongGravity;
    this.vy = right.y * alongRight + g.y * alongGravity;

    this.moveAxis(world, 'x', this.vx * dt, hx, hy);
    this.moveAxis(world, 'y', this.vy * dt, hx, hy);

    // Resting on a floor that faces against gravity?
    const probe = 0.07;
    this.onGround = this.overlapsSolid(world, this.x + g.x * probe, this.y + g.y * probe, hx, hy);
    if (this.onGround) {
      // Kill the leftover gravity velocity so the body does not jitter on the surface.
      const vg = this.vx * g.x + this.vy * g.y;
      if (vg > 0) {
        this.vx -= g.x * vg;
        this.vy -= g.y * vg;
      }
    }

    if (Math.abs(alongRight) > 0.6 && this.onGround) this.stepPhase += dt * 12;
    else this.stepPhase = 0;
  }

  /** Whole player is inside a solid: used for stuck bodies after a gravity turn. */
  stuckIn(world, g) {
    const { hx, hy } = this.extents(g);
    return this.overlapsSolid(world, this.x, this.y, hx, hy);
  }

  overlapsSolid(world, cx, cy, hx, hy) {
    const eps = 0.002;
    const x0 = Math.floor(cx - hx + eps);
    const x1 = Math.floor(cx + hx - eps);
    const y0 = Math.floor(cy - hy + eps);
    const y1 = Math.floor(cy + hy - eps);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (world.solidAt(x, y)) return true;
      }
    }
    return false;
  }

  moveAxis(world, axis, amount, hx, hy) {
    if (amount === 0) return;
    this[axis] += amount;
    const xs = [Math.floor(this.x - hx + 0.002), Math.floor(this.x + hx - 0.002)];
    const ys = [Math.floor(this.y - hy + 0.002), Math.floor(this.y + hy - 0.002)];

    if (axis === 'x') {
      if (amount > 0) {
        let hit = Infinity;
        for (let y = ys[0]; y <= ys[1]; y++) if (world.solidAt(xs[1], y)) hit = Math.min(hit, xs[1]);
        if (hit !== Infinity) {
          this.x = hit - hx - 0.001;
          this.vx = 0;
        }
      } else {
        let hit = -Infinity;
        for (let y = ys[0]; y <= ys[1]; y++) if (world.solidAt(xs[0], y)) hit = Math.max(hit, xs[0]);
        if (hit !== -Infinity) {
          this.x = hit + 1 + hx + 0.001;
          this.vx = 0;
        }
      }
    } else {
      if (amount > 0) {
        let hit = Infinity;
        for (let x = xs[0]; x <= xs[1]; x++) if (world.solidAt(x, ys[1])) hit = Math.min(hit, ys[1]);
        if (hit !== Infinity) {
          this.y = hit - hy - 0.001;
          this.vy = 0;
        }
      } else {
        let hit = -Infinity;
        for (let x = xs[0]; x <= xs[1]; x++) if (world.solidAt(x, ys[0])) hit = Math.max(hit, ys[0]);
        if (hit !== -Infinity) {
          this.y = hit + 1 + hy + 0.001;
          this.vy = 0;
        }
      }
    }
  }
}
