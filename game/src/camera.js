// The camera does two jobs: it trails the player, and it rolls so the current gravity always reads
// as screen-down. Rolling is eased, so every placement makes the whole quarry tumble around you.

import { VIEW, CELL, TUNING } from './config.js';
import { cameraRoll, approachAngle } from './gravity.js';

export class Camera {
  constructor(x, y, gravityIndex = 0) {
    this.x = x;
    this.y = y;
    this.angle = cameraRoll(gravityIndex);
    this.shake = 0;
  }

  /** Ease the centre onto a point set back from the player against gravity, so there is room to
   *  see what the walker is about to land on. */
  follow(px, py, g, dt) {
    const lead = 1.7;
    const targetX = px - g.x * lead;
    const targetY = py - g.y * lead;
    const k = 1 - Math.exp(-TUNING.cameraLag * dt);
    this.x += (targetX - this.x) * k;
    this.y += (targetY - this.y) * k;
  }

  /** Roll toward the angle that puts gravity `index` at screen-down. */
  rollTo(gravityIndex, dt) {
    this.angle = approachAngle(this.angle, cameraRoll(gravityIndex), 7.5, dt);
  }

  snap(gravityIndex) {
    this.angle = cameraRoll(gravityIndex);
  }

  worldToScreen(wx, wy) {
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    const dx = (wx - this.x) * CELL;
    const dy = (wy - this.y) * CELL;
    return {
      x: dx * cos - dy * sin + VIEW.w / 2,
      y: dx * sin + dy * cos + VIEW.h / 2,
    };
  }

  screenToWorld(sx, sy) {
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    const u = (sx - VIEW.w / 2) / CELL;
    const v = (sy - VIEW.h / 2) / CELL;
    return {
      x: u * cos + v * sin + this.x,
      y: -u * sin + v * cos + this.y,
    };
  }

  /** Apply the rolling world transform: rotate about the screen centre, scale, centre on camera. */
  apply(ctx) {
    ctx.save();
    ctx.translate(VIEW.w / 2, VIEW.h / 2);
    ctx.rotate(this.angle);
    ctx.scale(CELL, CELL);
    ctx.translate(-this.x, -this.y);
  }

  /** The world rectangle the screen covers, as cell bounds. */
  visibleCells(margin = 2) {
    const corners = [
      this.screenToWorld(0, 0),
      this.screenToWorld(VIEW.w, 0),
      this.screenToWorld(0, VIEW.h),
      this.screenToWorld(VIEW.w, VIEW.h),
    ];
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const c of corners) {
      minX = Math.min(minX, c.x);
      maxX = Math.max(maxX, c.x);
      minY = Math.min(minY, c.y);
      maxY = Math.max(maxY, c.y);
    }
    return {
      x0: Math.floor(minX) - margin,
      x1: Math.ceil(maxX) + margin,
      y0: Math.floor(minY) - margin,
      y1: Math.ceil(maxY) + margin,
    };
  }
}
