// The twist, kept in one place: gravity is a 4-way direction that steps clockwise every time the
// player places a block. Everything that falls reads its direction from here, and the camera angle
// and HUD compass are derived from the same counter so they can never disagree with the physics.
import { GRAVITY } from './config.js';

export class Gravity {
  constructor() {
    this.reset();
  }

  reset() {
    this.turns = 0;
    this.index = 0;
    this.dir = GRAVITY[0];
  }

  rotate() {
    this.turns += 1;
    this.index = (this.index + 1) % GRAVITY.length;
    this.dir = GRAVITY[this.index];
    return this.dir;
  }

  // Used by the screenshot scenes, which need a known direction without any placement history.
  setIndex(index) {
    this.turns = ((index % 4) + 4) % 4;
    this.index = this.turns;
    this.dir = GRAVITY[this.index];
  }

  // Screen-right and screen-up as world vectors, so controls stay screen-relative.
  get right() {
    return { x: this.dir.y, y: -this.dir.x };
  }

  get up() {
    return { x: -this.dir.x, y: -this.dir.y };
  }

  // The camera turns the world so gravity draws downward; one quarter-turn per placement.
  get cameraAngle() {
    return (-this.turns * Math.PI) / 2;
  }

  // The compass arrow lives in screen space; it swings a quarter-turn clockwise each placement.
  get compassAngle() {
    return Math.PI / 2 + (this.turns * Math.PI) / 2;
  }
}
