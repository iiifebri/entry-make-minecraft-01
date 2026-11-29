// The run: state machine, the placing rule that turns gravity, shard pickup, loose sand, hazards,
// the clock and the score. Everything that changes between title, play, pause, win and lose.

import { WORLD, AIR, SAND, BEDROCK, LAVA, BLOCKS, HOTBAR, TUNING, SHARD_SCORE, TIME_SCORE } from './config.js';
import { gravityOf, turnClockwise, screenAxes } from './gravity.js';
import { World } from './world.js';
import { Player } from './player.js';
import { Camera } from './camera.js';
import { Sound } from './audio.js';

export class Game {
  constructor(seed = 7, sound = new Sound()) {
    this.seed = seed;
    this.sound = sound;
    this.world = new World(seed);
    this.player = new Player(this.world.spawn.x, this.world.spawn.y);
    this.camera = new Camera(this.player.x, this.player.y, 0);
    this.gravityIndex = 0;
    this.previewGravity = 0;
    this.previewTimer = 0;
    this.hotbar = 0;
    this.blocksPlaced = 0;
    this.shards = [];
    this.looseSand = [];
    this.bursts = [];
    this.state = 'title';
    this.elapsed = 0;
    this.time = 0;
    this.target = null;
    this.loseReason = '';
    this.loseHint = '';
    this.aim = { x: 0, y: 0 };
    this.shotMode = false;
    this.frozen = false;
    this.resetRun();
  }

  // ---------------------------------------------------------------- run state

  resetRun() {
    this.world = new World(this.seed);
    this.shards = this.world.spots.map((spot) => ({ x: spot.x, y: spot.y, tag: spot.tag, taken: false }));
    this.player.respawn(this.world.spawn.x, this.world.spawn.y);
    this.gravityIndex = 0;
    this.camera.x = this.player.x;
    this.camera.y = this.player.y;
    this.camera.snap(0);
    this.blocksPlaced = 0;
    this.elapsed = 0;
    this.looseSand = [];
    this.bursts = [];
    this.target = null;
    this.loseReason = '';
    this.loseHint = '';
  }

  startRun() {
    this.resetRun();
    this.state = 'play';
    this.sound.ensure();
  }

  restart() {
    this.resetRun();
    this.state = 'play';
  }

  togglePause() {
    if (this.state === 'play') this.state = 'paused';
    else if (this.state === 'paused') this.state = 'play';
  }

  timeLeft() {
    return Math.max(0, TUNING.timeLimit - this.elapsed);
  }

  shardCount() {
    return this.shards.filter((s) => s.taken).length;
  }

  score() {
    return this.shardCount() * SHARD_SCORE + this.blocksPlaced + Math.floor(this.timeLeft()) * TIME_SCORE;
  }

  gravity() {
    return gravityOf(this.gravityIndex);
  }

  // ---------------------------------------------------------------- step

  update(dt, input) {
    this.time += dt;

    if (this.state === 'title') {
      this.previewTimer += dt;
      if (this.previewTimer > 1.5) {
        this.previewTimer = 0;
        this.previewGravity = (this.previewGravity + 1) % 4;
      }
      this.camera.rollTo(this.previewGravity, dt);
      this.camera.follow(this.player.x, this.player.y, gravityOf(this.previewGravity), dt);
      this.stepSand(dt);
      return;
    }

    if (this.state === 'paused') return;

    if (this.state === 'win' || this.state === 'lose') {
      this.camera.rollTo(this.gravityIndex, dt);
      this.camera.follow(this.player.x, this.player.y, this.gravity(), dt);
      this.stepSand(dt);
      this.stepBursts(dt);
      return;
    }

    this.elapsed += dt;
    if (this.elapsed >= TUNING.timeLimit) {
      this.fail('OUT OF TIME', 'The quarry keeps its shards. Five minutes, every time.');
      return;
    }

    const g = this.gravity();
    if (input.jumpPressed()) {
      this.player.pressJump();
      this.sound.jump();
    }
    this.player.update(dt, this.world, g, input.moveX);
    this.camera.rollTo(this.gravityIndex, dt);
    this.camera.follow(this.player.x, this.player.y, g, dt);

    this.updateAim(input);
    const clicks = input.drainClicks();
    if (clicks.dig) this.dig();
    if (clicks.place) this.place();

    this.stepSand(dt);
    this.stepBursts(dt);
    this.collectShards();
    this.checkHazards();
  }

  // ---------------------------------------------------------------- aim, dig, place

  updateAim(input) {
    if (!input.pointerSeen) {
      this.target = null;
      return;
    }
    const world = this.camera.screenToWorld(input.mouse.x, input.mouse.y);
    this.aim = world;
    const x = Math.floor(world.x);
    const y = Math.floor(world.y);
    if (!this.world.inside(x, y)) {
      this.target = null;
      return;
    }
    const id = this.world.get(x, y);
    const reach = Math.hypot(world.x - this.player.x, world.y - this.player.y) <= TUNING.reach;
    this.target = {
      x,
      y,
      reach,
      valid: reach && (id === AIR ? this.canPlaceAt(x, y) : id !== BEDROCK && id !== LAVA),
    };
  }

  /** Air, next to something solid, and not inside the walker's own body. */
  canPlaceAt(x, y) {
    if (this.world.get(x, y) !== AIR) return false;
    const near = this.world.solidAt(x + 1, y) || this.world.solidAt(x - 1, y) || this.world.solidAt(x, y + 1) || this.world.solidAt(x, y - 1);
    if (!near) return false;
    const { hx, hy } = this.player.extents(this.gravity());
    const px = this.player.x;
    const py = this.player.y;
    const bodyOverlaps = x + 1 > px - hx && x < px + hx && y + 1 > py - hy && y < py + hy;
    return !bodyOverlaps;
  }

  dig() {
    const t = this.target;
    if (!t || !t.reach) return;
    const id = this.world.get(t.x, t.y);
    if (id === AIR || id === BEDROCK || id === LAVA) return;
    this.world.set(t.x, t.y, AIR);
    this.sound.dig();
    this.spawnBurst(t.x + 0.5, t.y + 0.5, BLOCKS[id].speck, 6);
    this.settleSand();
  }

  place() {
    const t = this.target;
    if (!t || !t.reach || !this.canPlaceAt(t.x, t.y)) return;
    const id = HOTBAR[this.hotbar];
    this.world.set(t.x, t.y, id);
    this.blocksPlaced += 1;
    this.sound.place();
    this.spawnBurst(t.x + 0.5, t.y + 0.5, BLOCKS[id].speck, 5);
    this.turnGravity();
  }

  /** Every placement is a quarter turn: down, left, up, right. */
  turnGravity() {
    this.gravityIndex = turnClockwise(this.gravityIndex);
    this.sound.turn();
    this.camera.shake = 0.35;
    this.settleSand();
    // A placed block can leave the walker standing in mid-air, which is the whole point.
    this.player.onGround = false;
  }

  // ---------------------------------------------------------------- loose sand

  /** Any sand with nothing under it along gravity becomes a falling grain. */
  settleSand() {
    const g = this.gravity();
    const world = this.world;
    for (let y = 0; y < world.h; y++) {
      for (let x = 0; x < world.w; x++) {
        if (world.get(x, y) !== SAND) continue;
        const ax = x + g.x;
        const ay = y + g.y;
        if (world.solidAt(ax, ay)) continue;
        world.set(x, y, AIR);
        this.looseSand.push({ x: x + 0.5, y: y + 0.5, vx: g.x * 2, vy: g.y * 2 });
      }
    }
  }

  stepSand(dt) {
    const g = this.gravity();
    const world = this.world;
    let landed = false;
    for (let i = this.looseSand.length - 1; i >= 0; i--) {
      const grain = this.looseSand[i];
      grain.vx += g.x * TUNING.gravity * dt;
      grain.vy += g.y * TUNING.gravity * dt;
      const speed = Math.hypot(grain.vx, grain.vy);
      if (speed > TUNING.maxFall) {
        grain.vx = (grain.vx / speed) * TUNING.maxFall;
        grain.vy = (grain.vy / speed) * TUNING.maxFall;
      }
      grain.x += grain.vx * dt;
      grain.y += grain.vy * dt;

      const cx = Math.floor(grain.x);
      const cy = Math.floor(grain.y);
      const ax = Math.floor(grain.x + g.x * 0.62);
      const ay = Math.floor(grain.y + g.y * 0.62);
      const outside = cx < 0 || cy < 0 || cx >= world.w || cy >= world.h;

      if (outside) {
        this.looseSand.splice(i, 1);
        continue;
      }
      if (world.solidAt(ax, ay) || world.solidAt(cx, cy)) {
        if (!world.solidAt(cx, cy)) world.set(cx, cy, SAND);
        this.looseSand.splice(i, 1);
        landed = true;
      }
    }
    if (landed) this.settleSand();
  }

  // ---------------------------------------------------------------- shards, bursts, hazards

  collectShards() {
    const r = TUNING.shardRadius;
    for (const shard of this.shards) {
      if (shard.taken) continue;
      const d = Math.hypot(shard.x - this.player.x, shard.y - this.player.y);
      if (d <= r) {
        shard.taken = true;
        this.sound.shard();
        this.spawnBurst(shard.x, shard.y, '#d9bcff', 14);
        if (this.shardCount() === this.shards.length) this.win();
      }
    }
  }

  spawnBurst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.6;
      const speed = 1.6 + Math.random() * 3.2;
      this.bursts.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 0.55, max: 0.55, color });
    }
  }

  stepBursts(dt) {
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.bursts.splice(i, 1);
        continue;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vx *= 0.92;
      b.vy *= 0.92;
    }
  }

  checkHazards() {
    const g = this.gravity();
    const { hx, hy } = this.player.extents(g);
    const inset = 0.22;
    const x0 = Math.floor(this.player.x - hx + inset);
    const x1 = Math.floor(this.player.x + hx - inset);
    const y0 = Math.floor(this.player.y - hy + inset);
    const y1 = Math.floor(this.player.y + hy - inset);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (this.world.get(x, y) === LAVA) {
          this.sound.sizzle();
          this.fail('MELTED', 'Lava is not a floor. A placement would have turned you sideways.');
          return;
        }
      }
    }

    const m = TUNING.voidMargin;
    if (
      this.player.x < -m ||
      this.player.y < -m ||
      this.player.x > WORLD.w + m ||
      this.player.y > WORLD.h + m
    ) {
      this.fail('LOST TO THE VOID', 'The island has edges. Gravity gave you one more push than you needed.');
      return;
    }
  }

  win() {
    this.state = 'win';
    this.sound.win();
  }

  fail(reason, hint) {
    if (this.state !== 'play') return;
    this.loseReason = reason;
    this.loseHint = hint;
    this.state = 'lose';
    this.sound.lose();
  }

  /** Where the player would stand if dropped from a cell: a convenience for staged scenes. */
  standAt(x, y) {
    this.player.respawn(x + 0.5, y + 0.5);
    this.camera.x = this.player.x;
    this.camera.y = this.player.y;
  }

  /** Screen-relative axes for staged framing. */
  axes() {
    return screenAxes(this.gravity());
  }
}
