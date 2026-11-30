// The world: one seeded floating island (dirt, teal stone, sand pockets, lava, bedrock, a detached
// shelf), the six grav-shards, and the loose-sand rule that makes sand pour along gravity.
import { BLOCK, SOLID, TILE, WORLD_COLS, WORLD_ROWS } from './config.js';
import { makeNoise, makeRandom } from './random.js';

const SKY = 0;
const SHARD_RADIUS = 13;

export class World {
  constructor(seed) {
    this.seed = seed >>> 0;
    this.cells = new Uint8Array(WORLD_COLS * WORLD_ROWS);
    this.top = new Int16Array(WORLD_COLS).fill(-1);
    this.bottom = new Int16Array(WORLD_COLS).fill(-1);
    this.shards = [];
    this.spawn = { x: WORLD_COLS / 2, y: 18 };
    this.generate();
  }

  index(cx, cy) {
    return cy * WORLD_COLS + cx;
  }

  inBounds(cx, cy) {
    return cx >= 0 && cy >= 0 && cx < WORLD_COLS && cy < WORLD_ROWS;
  }

  get(cx, cy) {
    return this.inBounds(cx, cy) ? this.cells[this.index(cx, cy)] : SKY;
  }

  set(cx, cy, kind) {
    if (this.inBounds(cx, cy)) this.cells[this.index(cx, cy)] = kind;
  }

  isSolid(cx, cy) {
    return SOLID[this.get(cx, cy)] === true;
  }

  isLava(cx, cy) {
    return this.get(cx, cy) === BLOCK.LAVA;
  }

  cellAtPoint(px, py) {
    return { cx: Math.floor(px / TILE), cy: Math.floor(py / TILE) };
  }

  generate() {
    const rnd = makeRandom(this.seed);
    const wobble = makeNoise(rnd, 3);
    const left = 6;
    const right = 53;

    for (let x = left; x <= right; x++) {
      const span = (x - left) / (right - left);
      const arch = Math.sin(Math.PI * span);
      const top = Math.round(20 - 4 * arch + wobble(x * 0.35) * 2.6);
      const bottom = Math.round(25 + 11 * arch + wobble(x * 0.21 + 37) * 3.2);
      this.top[x] = top;
      this.bottom[x] = bottom;
      for (let y = top; y <= bottom; y++) {
        let kind = BLOCK.STONE;
        if (y < top + 3) kind = BLOCK.DIRT;
        if (y >= bottom - 1) kind = BLOCK.BEDROCK;
        this.set(x, y, kind);
      }
    }

    // Amber sand pockets sitting in the surface soil.
    for (let n = 0; n < 6; n++) {
      const x0 = rnd.int(left + 3, right - 6);
      const width = rnd.int(2, 4);
      for (let x = x0; x < x0 + width && x <= right; x++) {
        if (this.top[x] < 0) continue;
        const depth = rnd.int(1, 3);
        for (let y = this.top[x]; y < this.top[x] + depth; y++) this.set(x, y, BLOCK.SAND);
      }
    }

    // Hollows dug through the stone, so there is something to fall into.
    for (let n = 0; n < 9; n++) {
      const cx = rnd.int(left + 4, right - 4);
      if (this.top[cx] < 0) continue;
      const cy = rnd.int(this.top[cx] + 5, Math.max(this.top[cx] + 6, this.bottom[cx] - 4));
      const rx = rnd.range(1.3, 3.4);
      const ry = rnd.range(1.1, 2.6);
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
        for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
          const dx = (x - cx) / rx;
          const dy = (y - cy) / ry;
          if (dx * dx + dy * dy <= 1 && this.get(x, y) !== BLOCK.BEDROCK) this.set(x, y, BLOCK.EMPTY);
        }
      }
    }

    // Two lava pools: a hollow lined with molten rock, deep in the island.
    const pools = [];
    for (let n = 0; n < 2; n++) {
      const cx = rnd.int(left + 10, right - 12);
      const surface = this.top[cx];
      const py = Math.min(this.bottom[cx] - 4, surface + rnd.int(7, 10));
      const half = rnd.int(2, 3);
      for (let x = cx - half; x <= cx + half; x++) {
        for (let y = py - 2; y <= py; y++) {
          if (this.get(x, y) === BLOCK.BEDROCK) continue;
          this.set(x, y, y === py ? BLOCK.LAVA : BLOCK.EMPTY);
        }
      }
      pools.push({ cx, py });
    }

    // A stone shelf floating above the island: its underside is a walkable ceiling when gravity is up.
    const shelfLeft = 34;
    const shelfRight = 50;
    for (let x = shelfLeft; x <= shelfRight; x++) {
      for (let y = 6; y <= 10; y++) {
        this.set(x, y, y === 6 ? BLOCK.DIRT : BLOCK.STONE);
      }
    }

    // A recess under the island's belly: only the underside walker can stand in it.
    const bellyX = 22;
    if (this.bottom[bellyX] > 0) {
      for (let x = bellyX - 1; x <= bellyX + 1; x++) {
        const b = this.bottom[x];
        this.set(x, b - 1, BLOCK.EMPTY);
        this.set(x, b, BLOCK.EMPTY);
      }
    }

    // A deep well with a shard stuck to its far wall: fall sideways down it to reach it.
    const wellX = 12;
    for (let y = this.top[wellX] + 1; y <= this.top[wellX] + 9; y++) {
      this.set(wellX, y, BLOCK.EMPTY);
      this.set(wellX + 1, y, BLOCK.EMPTY);
    }

    this.spawn = { x: (30 + 0.5) * TILE, y: (this.top[30] - 1) * TILE };

    // Six shards: two on the surface side, two in the dark, two on walls that only the twist can reach.
    this.shards = [];
    const spots = [
      { cx: 15, cy: this.top[15] - 1, hint: 'surface' },
      { cx: 27, cy: this.top[27] + 3, hint: 'dig' },
      { cx: bellyX, cy: this.bottom[bellyX] - 2, hint: 'under the belly (gravity up)' },
      { cx: wellX, cy: this.top[wellX] + 5, hint: 'down the well (gravity sideways)' },
      { cx: 42, cy: 11, hint: 'under the shelf (gravity up)' },
      { cx: Math.min(right - 1, pools[0].cx + 6), cy: pools[0].py, hint: 'beside the lava' },
    ];
    for (const spot of spots) {
      if (!this.inBounds(spot.cx, spot.cy)) continue;
      this.set(spot.cx, spot.cy, BLOCK.EMPTY);
      this.shards.push({
        cx: spot.cx,
        cy: spot.cy,
        x: (spot.cx + 0.5) * TILE,
        y: (spot.cy + 0.5) * TILE,
        hint: spot.hint,
        taken: false,
        bob: this.shards.length * 0.9,
      });
    }
    // The shard under the shelf needs the shelf intact above it, so no carving happened there.
    this.shards[4].x = (42 + 0.5) * TILE;
    this.shards[4].y = 11.6 * TILE;
  }

  shardNear(px, py) {
    for (const shard of this.shards) {
      if (shard.taken) continue;
      const dx = shard.x - px;
      const dy = shard.y - py;
      if (dx * dx + dy * dy <= SHARD_RADIUS * SHARD_RADIUS) return shard;
    }
    return null;
  }

  resetShards() {
    for (const shard of this.shards) shard.taken = false;
  }

  // Loose sand slides one cell along gravity when the cell it should rest on is empty. Sand nearest
  // the destination moves first, so a whole column shifts a cell per tick instead of telescoping.
  stepSand(gravity) {
    const g = gravity.dir;
    const moving = [];
    for (let y = 0; y < WORLD_ROWS; y++) {
      for (let x = 0; x < WORLD_COLS; x++) {
        if (this.cells[this.index(x, y)] === BLOCK.SAND) moving.push(x, y);
      }
    }
    const order = [];
    for (let i = 0; i < moving.length; i += 2) {
      const x = moving[i];
      const y = moving[i + 1];
      order.push({ x, y, key: x * g.x + y * g.y });
    }
    order.sort((a, b) => b.key - a.key);
    let moved = false;
    for (const cell of order) {
      if (this.get(cell.x, cell.y) !== BLOCK.SAND) continue;
      const tx = cell.x + g.x;
      const ty = cell.y + g.y;
      if (!this.inBounds(tx, ty)) continue;
      if (this.get(tx, ty) !== BLOCK.EMPTY) continue;
      this.set(cell.x, cell.y, BLOCK.EMPTY);
      this.set(tx, ty, BLOCK.SAND);
      moved = true;
    }
    return moved;
  }
}
