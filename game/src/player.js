// The digger: AABB physics against the voxel grid, driven in screen space. Walk along gravity's
// perpendicular, jump against gravity, and land on whatever surface gravity currently points at.
import { FALL_ACCEL, JUMP_SPEED, MAX_FALL, PLAYER_H, PLAYER_W, TILE, WALK_SPEED } from './config.js';

export class Player {
  constructor() {
    this.reset({ x: 30 * TILE, y: 18 * TILE });
  }

  reset(spawn) {
    this.x = spawn.x;
    this.y = spawn.y;
    this.vx = 0;
    this.vy = 0;
    this.grounded = false;
    this.face = 1;
    this.step = 0;
    this.squash = 0;
  }

  collidesAt(world, x, y) {
    const inset = 1;
    const left = Math.floor((x - PLAYER_W / 2 + inset) / TILE);
    const right = Math.floor((x + PLAYER_W / 2 - inset) / TILE);
    const top = Math.floor((y - PLAYER_H / 2 + inset) / TILE);
    const bottom = Math.floor((y + PLAYER_H / 2 - inset) / TILE);
    for (let cy = top; cy <= bottom; cy++) {
      for (let cx = left; cx <= right; cx++) {
        if (world.isSolid(cx, cy)) return true;
      }
    }
    return false;
  }

  overlapsCell(cx, cy) {
    const left = cx * TILE;
    const top = cy * TILE;
    return (
      this.x + PLAYER_W / 2 > left &&
      this.x - PLAYER_W / 2 < left + TILE &&
      this.y + PLAYER_H / 2 > top &&
      this.y - PLAYER_H / 2 < top + TILE
    );
  }

  // One world axis of motion, snapped out of the tile it hit. Returns true on contact.
  moveAxis(world, dx, dy, gravity) {
    const beforeX = this.x;
    const beforeY = this.y;
    this.x += dx;
    this.y += dy;
    if (!this.collidesAt(world, this.x, this.y)) return false;

    if (dx !== 0) {
      const edge = dx > 0
        ? Math.floor((this.x + PLAYER_W / 2) / TILE) * TILE
        : Math.ceil((this.x - PLAYER_W / 2) / TILE) * TILE;
      this.x = dx > 0 ? edge - PLAYER_W / 2 - 0.01 : edge + PLAYER_W / 2 + 0.01;
      this.vx = 0;
      if (dx * gravity.dir.x > 0) this.grounded = true;
    }
    if (dy !== 0) {
      const edge = dy > 0
        ? Math.floor((this.y + PLAYER_H / 2) / TILE) * TILE
        : Math.ceil((this.y - PLAYER_H / 2) / TILE) * TILE;
      this.y = dy > 0 ? edge - PLAYER_H / 2 - 0.01 : edge + PLAYER_H / 2 + 0.01;
      this.vy = 0;
      if (dy * gravity.dir.y > 0) this.grounded = true;
    }
    if (this.collidesAt(world, this.x, this.y)) {
      this.x = beforeX;
      this.y = beforeY;
    }
    return true;
  }

  // A one-tile ledge should be climbable without jumping: lift a little against gravity and retry.
  stepUp(world, gravity, dx, dy) {
    const lift = 11;
    const nx = this.x + gravity.up.x * lift;
    const ny = this.y + gravity.up.y * lift;
    if (this.collidesAt(world, nx, ny) || this.collidesAt(world, nx + dx, ny + dy)) return false;
    this.x = nx;
    this.y = ny;
    this.moveAxis(world, dx, dy, gravity);
    return true;
  }

  update(world, gravity, input, dt) {
    const dir = gravity.dir;
    const right = gravity.right;
    const up = gravity.up;

    // Walk: steer the velocity component along screen-right toward the key input.
    const wanted = input.axis * WALK_SPEED;
    const along = this.vx * right.x + this.vy * right.y;
    const next = along + (wanted - along) * Math.min(1, dt * 12);
    this.vx += (next - along) * right.x;
    this.vy += (next - along) * right.y;
    if (input.axis !== 0) this.face = input.axis;

    if (input.jump && this.grounded) {
      this.vx += up.x * JUMP_SPEED;
      this.vy += up.y * JUMP_SPEED;
      this.grounded = false;
      this.squash = 1;
    }

    // Gravity, capped so a long fall stays controllable.
    const fallen = this.vx * dir.x + this.vy * dir.y;
    const fallenNext = Math.min(fallen + FALL_ACCEL * dt, MAX_FALL);
    this.vx += (fallenNext - fallen) * dir.x;
    this.vy += (fallenNext - fallen) * dir.y;

    this.grounded = false;
    const dx = this.vx * dt;
    const dy = this.vy * dt;
    if (dx !== 0 && this.moveAxis(world, dx, 0, gravity) && input.axis !== 0 && right.x !== 0) {
      this.stepUp(world, gravity, dx, 0);
    }
    if (dy !== 0 && this.moveAxis(world, 0, dy, gravity) && input.axis !== 0 && right.y !== 0) {
      this.stepUp(world, gravity, 0, dy);
    }

    // A rest check, so standing still still counts as grounded (and still allows a jump).
    if (!this.grounded && this.collidesAt(world, this.x + dir.x * 0.8, this.y + dir.y * 0.8)) {
      this.grounded = true;
    }

    const walking = Math.abs(along);
    this.step += dt * walking * 0.05;
    this.squash = Math.max(0, this.squash - dt * 4);
  }
}
