// The run: title, play, pause, win and lose; digging and placing; the sand clock; shard pickup;
// score. Placing a block is the only thing that turns gravity, and it turns it before the next
// physics step so the player feels the world swing immediately.
import { BLOCK, CANVAS_H, CANVAS_W, HOTBAR, REACH, ROUND_SECONDS, TILE, WORLD_COLS, WORLD_ROWS } from './config.js';
import { Camera } from './camera.js';
import { Gravity } from './gravity.js';
import { Player } from './player.js';
import { Sfx } from './audio.js';
import { World } from './world.js';

export class Game {
  constructor(seed = 7) {
    this.seed = seed;
    this.world = new World(seed);
    this.player = new Player();
    this.player.reset(this.world.spawn);
    this.gravity = new Gravity();
    this.camera = new Camera();
    this.sfx = new Sfx();
    this.state = 'title';
    this.slot = 0;
    this.placed = 0;
    this.collected = 0;
    this.timeLeft = ROUND_SECONDS;
    this.elapsed = 0;
    this.sandClock = 0;
    this.loseReason = '';
    this.rotationFlash = 0;
    this.pickFlash = 0;
    this.hover = null;
    this.shotMode = false;
    this.finalScore = 0;
    this.camera.zoom = 0.72;
    this.camera.x = 30 * TILE;
    this.camera.y = 17 * TILE;
  }

  get score() {
    return this.collected * 100 + this.placed + Math.floor(this.timeLeft);
  }

  get totalShards() {
    return this.world.shards.length;
  }

  startRun(seed = this.seed) {
    this.seed = seed;
    this.world = new World(seed);
    this.gravity.reset();
    this.player.reset(this.world.spawn);
    this.slot = 0;
    this.placed = 0;
    this.collected = 0;
    this.timeLeft = ROUND_SECONDS;
    this.sandClock = 0;
    this.loseReason = '';
    this.rotationFlash = 0;
    this.pickFlash = 0;
    this.finalScore = 0;
    this.state = 'playing';
    this.camera.zoom = 0.92;
    this.camera.snap(this.player, this.gravity);
  }

  restart() {
    this.startRun((this.seed * 31 + 11) % 100003);
  }

  fail(reason) {
    if (this.state !== 'playing') return;
    this.state = 'lost';
    this.loseReason = reason;
    this.finalScore = this.score;
    this.sfx.lose();
  }

  dig(cx, cy) {
    const kind = this.world.get(cx, cy);
    if (kind === BLOCK.EMPTY || kind === BLOCK.BEDROCK) {
      this.sfx.denied();
      return false;
    }
    this.world.set(cx, cy, BLOCK.EMPTY);
    this.sfx.dig();
    return true;
  }

  place(cx, cy) {
    if (this.world.get(cx, cy) !== BLOCK.EMPTY) {
      this.sfx.denied();
      return false;
    }
    if (this.player.overlapsCell(cx, cy)) {
      this.sfx.denied();
      return false;
    }
    this.world.set(cx, cy, HOTBAR[this.slot]);
    this.placed += 1;
    this.gravity.rotate();
    this.rotationFlash = 1;
    this.sfx.place();
    this.sfx.rotate();
    return true;
  }

  aimAt(screenX, screenY) {
    const world = this.camera.screenToWorld(screenX, screenY, CANVAS_W, CANVAS_H);
    const cell = this.world.cellAtPoint(world.x, world.y);
    const dx = (cell.cx + 0.5) * TILE - this.player.x;
    const dy = (cell.cy + 0.5) * TILE - this.player.y;
    const reach = dx * dx + dy * dy <= REACH * REACH;
    return { cx: cell.cx, cy: cell.cy, reach, inside: this.world.inBounds(cell.cx, cell.cy) };
  }

  touchesLava() {
    const p = this.player;
    const probes = [
      [p.x, p.y],
      [p.x - 6, p.y + 7],
      [p.x + 6, p.y + 7],
      [p.x, p.y - 7],
    ];
    for (const [px, py] of probes) {
      const cell = this.world.cellAtPoint(px, py);
      if (this.world.isLava(cell.cx, cell.cy)) return true;
    }
    return false;
  }

  update(dt, input, frozen = false) {
    dt = Math.min(dt, 0.05);
    this.elapsed += dt;
    input.sample();

    if (input.wantRestart) {
      if (this.state === 'title') this.startRun(this.seed);
      else this.restart();
    }
    if (input.wantPause && (this.state === 'playing' || this.state === 'paused')) {
      this.state = this.state === 'playing' ? 'paused' : 'playing';
    }
    if (input.wantSlot > 0 && (this.state === 'playing' || this.state === 'paused')) {
      this.slot = Math.min(HOTBAR.length - 1, input.wantSlot - 1);
    }

    if (this.state === 'title') {
      const t = this.elapsed;
      this.camera.zoom = 0.72;
      this.camera.x = 30 * TILE + Math.sin(t * 0.23) * 20;
      this.camera.y = 17 * TILE + Math.sin(t * 0.17) * 9;
      this.camera.angle = Math.sin(t * 0.11) * 0.05;
      const clicked = input.takeClicks().length > 0;
      if (clicked || input.anyKey) {
        input.anyKey = false;
        this.startRun(this.seed);
      }
      input.clearEdges();
      return;
    }

    if (this.state === 'paused') {
      input.takeClicks();
      input.clearEdges();
      return;
    }

    if (this.state === 'won' || this.state === 'lost') {
      this.rotationFlash = Math.max(0, this.rotationFlash - dt * 1.4);
      this.pickFlash = Math.max(0, this.pickFlash - dt * 1.4);
      this.camera.update(dt, this.player, this.gravity);
      input.takeClicks();
      input.clearEdges();
      return;
    }

    this.rotationFlash = Math.max(0, this.rotationFlash - dt * 1.5);
    this.pickFlash = Math.max(0, this.pickFlash - dt * 1.5);

    if (!frozen) {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.fail('time');
        input.takeClicks();
        input.clearEdges();
        return;
      }
    }

    const aim = this.aimAt(input.mouse.x, input.mouse.y);
    this.hover = input.mouse.inside ? aim : null;

    for (const click of input.takeClicks()) {
      const target = this.aimAt(click.x, click.y);
      if (!target.inside) continue;
      if (!target.reach) {
        this.sfx.denied();
        continue;
      }
      if (click.button === 0) this.dig(target.cx, target.cy);
      else if (click.button === 2) this.place(target.cx, target.cy);
    }

    this.player.update(this.world, this.gravity, input, dt);

    this.sandClock += dt;
    while (this.sandClock >= 0.07) {
      this.sandClock -= 0.07;
      this.world.stepSand(this.gravity);
    }

    if (!frozen) {
      const shard = this.world.shardNear(this.player.x, this.player.y);
      if (shard) {
        shard.taken = true;
        this.collected += 1;
        this.pickFlash = 1;
        this.sfx.shard();
        if (this.collected >= this.totalShards) {
          this.state = 'won';
          this.finalScore = this.score;
          this.sfx.win();
        }
      }
      if (this.state === 'playing' && this.touchesLava()) this.fail('lava');
      if (this.state === 'playing') {
        const p = this.player;
        const marginX = 2 * TILE;
        const marginY = 3 * TILE;
        if (
          p.x < -marginX ||
          p.x > (WORLD_COLS + 2) * TILE ||
          p.y < -marginY ||
          p.y > (WORLD_ROWS + 3) * TILE
        ) {
          this.fail('void');
        }
      }
    }

    this.camera.update(dt, this.player, this.gravity);
    input.clearEdges();
  }
}
