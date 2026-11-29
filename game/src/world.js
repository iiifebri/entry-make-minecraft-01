// The quarry: one seeded floating island with sky all around it. Everything the run needs to be a
// place -- surface, dirt, stone, sand dunes, lava pools, bedrock, a hollow chamber, an overhang with
// a walkable underside, a spire with a capped top and a pit too deep to jump out of -- is carved
// here, and the six shard anchors are chosen against the finished terrain.

import { WORLD, AIR, DIRT, STONE, SAND, LAVA, BEDROCK, BLOCKS } from './config.js';
import { mulberry32, fbm, hash2 } from './random.js';

export class World {
  constructor(seed = 7) {
    this.seed = seed | 0;
    this.w = WORLD.w;
    this.h = WORLD.h;
    this.cells = new Uint8Array(this.w * this.h);
    this.surfaceY = new Int16Array(this.w).fill(-1);
    this.spots = [];
    this.spawn = { x: WORLD.cx + 0.5, y: 30 };
    this.generate();
  }

  index(x, y) {
    return y * this.w + x;
  }

  inside(x, y) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  get(x, y) {
    return this.inside(x, y) ? this.cells[this.index(x, y)] : AIR;
  }

  set(x, y, id) {
    if (this.inside(x, y)) this.cells[this.index(x, y)] = id;
  }

  solidAt(x, y) {
    const block = BLOCKS[this.get(x, y)];
    return block !== undefined && block.solid === true;
  }

  hotAt(x, y) {
    const block = BLOCKS[this.get(x, y)];
    return block !== undefined && block.hot === true;
  }

  /** The air cell a column's walker stands on top of, or -1 for sky. */
  groundAbove(x) {
    for (let y = 0; y < this.h; y++) {
      if (this.solidAt(x, y)) return y;
    }
    return -1;
  }

  // ---------------------------------------------------------------- generation

  generate() {
    const rand = mulberry32((this.seed * 2654435761) >>> 0);
    const salt = 4001 + this.seed * 31;
    const { cx, cy, rx, ry } = WORLD;

    // 1. The island body: an ellipse pushed around by noise, thick in the middle, ragged at the rim.
    const body = new Uint8Array(this.w * this.h);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        const wobble = (fbm(x * 0.085, y * 0.11, salt) - 0.5) * 0.34;
        if (nx * nx + ny * ny + wobble < 1) body[this.index(x, y)] = 1;
      }
    }

    // 2. Column tops and bottoms, so layers can be measured from the surface outward.
    const top = new Int16Array(this.w).fill(-1);
    const bottom = new Int16Array(this.w).fill(-1);
    for (let x = 0; x < this.w; x++) {
      for (let y = 0; y < this.h; y++) {
        if (body[this.index(x, y)] === 1) {
          if (top[x] < 0) top[x] = y;
          bottom[x] = y;
        }
      }
    }

    // 3. Materials: grass-coloured dirt crust, teal stone, sand dune pockets, bedrock floor.
    for (let x = 0; x < this.w; x++) {
      if (top[x] < 0) continue;
      const dune = fbm(x * 0.14, 3.3, salt + 90);
      const sandyColumn = dune > 0.58;
      for (let y = top[x]; y <= bottom[x]; y++) {
        const depth = y - top[x];
        const fromFloor = bottom[x] - y;
        let id = STONE;
        if (depth <= 3) id = sandyColumn && depth <= 2 ? SAND : DIRT;
        else if (depth <= 6 && fbm(x * 0.3, y * 0.3, salt + 7) > 0.62) id = SAND;
        else if (depth > 10 && fbm(x * 0.22, y * 0.22, salt + 23) > 0.58) id = DIRT;
        if (fromFloor <= 1) id = BEDROCK;
        this.set(x, y, id);
      }
    }

    // 4. Two lava pools sunk into the crust, in basins walled by stone.
    this.carveLavaPool(cx - 20, top[cx - 20]);
    this.carveLavaPool(cx + 17, top[cx + 17]);

    // 5. A hollow chamber in the stone with a shaft down from the surface.
    const roomX = cx + 4;
    const roomY = cy + 3;
    this.carveDisc(roomX, roomY, 3.2, AIR);
    for (let y = this.surfaceTop(roomX) + 1; y < roomY - 2; y++) {
      this.set(roomX, y, AIR);
      this.set(roomX + 1, y, AIR);
    }

    // 6. An overhang shelf jutting into open sky on the left: its underside is a ceiling to walk.
    for (let y = cy + 5; y <= cy + 8; y++) {
      for (let x = cx - 68; x <= cx - 33; x++) {
        const taper = x < cx - 62 ? AIR : y === cy + 5 ? DIRT : STONE;
        if (taper !== AIR) this.set(x, y, taper);
      }
    }

    // 7. A spire on the right with a wide cap: the cap's underside is a second ceiling.
    for (let y = 27; y < this.surfaceTop(cx + 25); y++) {
      for (let x = cx + 24; x <= cx + 27; x++) this.set(x, y, STONE);
    }
    for (let x = cx + 19; x <= cx + 33; x++) {
      this.set(x, 26, STONE);
      this.set(x, 27, x % 3 === 0 ? DIRT : STONE);
    }

    // 8. A deep pit: jumpable in, not climbable out while gravity points down.
    const pitX = cx - 15;
    const pitTop = this.surfaceTop(pitX);
    for (let y = pitTop; y < pitTop + 13; y++) {
      this.set(pitX, y, AIR);
      this.set(pitX + 1, y, AIR);
    }
    this.set(pitX, pitTop + 13, STONE);
    this.set(pitX + 1, pitTop + 13, STONE);

    // 9. Satellites in the sky, so every side of the island is an edge.
    this.blob(cx + 35, 31, 5, 3, STONE, salt + 55);
    this.blob(cx - 37, 41, 4, 2, SAND, salt + 61);
    this.blob(cx + 12, 15, 3, 2, STONE, salt + 67);

    // 10. A tumbling dune on the right rim: it pours the first time gravity turns sideways.
    for (let x = cx + 26; x <= cx + 32; x++) {
      const y = this.surfaceTop(x);
      if (y < 0) continue;
      this.set(x, y, SAND);
      if (hash2(x, 2, salt) > 0.4) this.set(x, y + 1, SAND);
      if (hash2(x, 3, salt) > 0.55) this.set(x, y - 1, SAND);
    }

    // 11. A rim of dirt on the shelf and the spire cap so they read as built-up land, not slabs.
    for (let x = cx - 60; x <= cx - 34; x++) {
      if (this.get(x, cy + 5) === STONE) this.set(x, cy + 4, DIRT);
    }

    this.recomputeSurface();
    this.chooseSpawns(rand);
  }

  /** Top solid row of a column, or -1. */
  surfaceTop(x) {
    for (let y = 0; y < this.h; y++) if (this.solidAt(x, y)) return y;
    return -1;
  }

  recomputeSurface() {
    for (let x = 0; x < this.w; x++) this.surfaceY[x] = this.surfaceTop(x);
  }

  carveDisc(x, y, r, id) {
    const r2 = r * r;
    for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) {
      for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) {
        if (dx * dx + dy * dy <= r2) this.set(x + dx, y + dy, id);
      }
    }
  }

  /** A stone-rimmed basin of lava sunk into the crust: a hot floor you can see coming. */
  carveLavaPool(x, topY) {
    if (topY < 0) return;
    const half = 4;
    for (let dx = -half; dx <= half; dx++) {
      const rim = Math.abs(dx) === half;
      for (let dy = 0; dy <= 3; dy++) {
        if (rim) this.set(x + dx, topY + dy, STONE);
        else this.set(x + dx, topY + dy, dy === 0 ? AIR : LAVA);
      }
      this.set(x + dx, topY + 4, STONE);
    }
  }

  blob(x, y, rx, ry, id, salt) {
    for (let dy = -ry; dy <= ry; dy++) {
      for (let dx = -rx; dx <= rx; dx++) {
        const d = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
        if (d < 1 + (fbm((x + dx) * 0.4, (y + dy) * 0.4, salt) - 0.5) * 0.5) {
          this.set(x + dx, y + dy, id);
        }
      }
    }
    // A dirt cap on a satellite's sky-facing side.
    for (let dx = -rx; dx <= rx; dx++) {
      const t = this.surfaceTop(x + dx);
      if (t >= 0 && Math.abs(x + dx - x) <= rx) this.set(x + dx, t, id === SAND ? SAND : DIRT);
    }
  }

  /** The six anchors, each chosen against terrain that exists by now. */
  chooseSpawns(rand) {
    const { cx, cy } = WORLD;
    this.spawn = { x: cx + 2.5, y: this.surfaceTop(cx + 2) - 2.2 };

    const shardFor = (x, y, tag) => ({
      x: x + 0.5,
      y: y + 0.5,
      tag,
    });

    const pitX = cx - 15;
    const pitTop = this.surfaceTop(pitX);
    // Two are out in the open, one is a dig, one sits at the bottom of the pit, and two hang under
    // ceilings -- the shelf's underside and the spire cap's underside -- which are only floors when
    // gravity points up.
    this.spots = [
      shardFor(cx + 9, this.surfaceTop(cx + 9) - 2, 'surface'),
      shardFor(cx + 1, this.surfaceTop(cx + 1) - 2, 'surface-west'),
      shardFor(cx + 5, cy + 3, 'chamber'),
      shardFor(cx - 52, cy + 9, 'undershelf'),
      shardFor(cx + 19, 28, 'underspire'),
      shardFor(pitX, pitTop + 10, 'pit'),
    ];
    void rand;
  }
}
