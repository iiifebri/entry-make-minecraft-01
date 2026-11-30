// The camera turns the world so gravity always draws down-screen: it follows the player and eases
// toward the quarter-turn that matches gravity, and it converts mouse aim back into world space.
import { TILE } from './config.js';

export class Camera {
  constructor() {
    this.x = 30 * TILE;
    this.y = 20 * TILE;
    this.angle = 0;
    this.zoom = 0.92;
  }

  snap(player, gravity) {
    this.x = player.x;
    this.y = player.y;
    this.angle = gravity.cameraAngle;
  }

  update(dt, player, gravity, snap = false) {
    const follow = snap ? 1 : Math.min(1, dt * 6);
    this.x += (player.x - this.x) * follow;
    this.y += (player.y - this.y) * follow;
    const target = gravity.cameraAngle;
    this.angle += (target - this.angle) * (snap ? 1 : Math.min(1, dt * 7));
  }

  begin(ctx, width, height) {
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate(this.angle);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.x, -this.y);
  }

  end(ctx) {
    ctx.restore();
  }

  screenToWorld(sx, sy, width, height) {
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    const u = (sx - width / 2) / this.zoom;
    const v = (sy - height / 2) / this.zoom;
    return { x: this.x + u * cos + v * sin, y: this.y - u * sin + v * cos };
  }

  // Whether a world cell can be on screen, with a margin for tiles clipped by the edges.
  cellVisible(cx, cy, width, height) {
    const halfW = width / 2 / this.zoom + TILE * 2;
    const halfH = height / 2 / this.zoom + TILE * 2;
    const dx = (cx + 0.5) * TILE - this.x;
    const dy = (cy + 0.5) * TILE - this.y;
    return Math.abs(dx) <= halfW && Math.abs(dy) <= halfH;
  }
}
