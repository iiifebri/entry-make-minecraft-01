// Tuning and the block table. Every colour in the game comes from here so the palette stays
// one thing: dark sky, teal rock, amber sand, violet shards.

export const VIEW = { w: 1280, h: 720 };
export const CELL = 24;

/** The world is a fixed cell grid; the island is one blob in the middle of it. */
export const WORLD = {
  w: 176,
  h: 132,
  cx: 88,
  cy: 66,
  rx: 40,
  ry: 23,
};

export const AIR = 0;
export const DIRT = 1;
export const STONE = 2;
export const SAND = 3;
export const PLANK = 4;
export const LAVA = 5;
export const BEDROCK = 6;

/** id -> what it is. `solid` blocks movement; `edge` is the bevel; `speck` the grain highlight. */
export const BLOCKS = {
  [DIRT]: { name: 'dirt', color: '#3d6259', edge: '#28453f', speck: '#547f74', solid: true },
  [STONE]: { name: 'stone', color: '#2c7d80', edge: '#1d5659', speck: '#4aa0a0', solid: true },
  [SAND]: { name: 'sand', color: '#e0a340', edge: '#b47a26', speck: '#f3c56d', solid: true },
  [PLANK]: { name: 'plank', color: '#a9703f', edge: '#7d4f2a', speck: '#c98d55', solid: true },
  [LAVA]: { name: 'lava', color: '#f4562a', edge: '#b32d12', speck: '#ffb347', solid: false, hot: true },
  [BEDROCK]: { name: 'bedrock', color: '#161d28', edge: '#0d121a', speck: '#2a3546', solid: true },
};

/** The three blocks the hotbar hands out. */
export const HOTBAR = [DIRT, STONE, PLANK];

export const PALETTE = {
  skyTop: '#0a0f1e',
  skyBottom: '#141d38',
  star: '#8fa6d8',
  fog: '#0d1526',
  player: '#ffd166',
  playerDark: '#8a6714',
  playerTrim: '#f2f6ff',
  shard: '#a86df5',
  shardLight: '#d9bcff',
  shardHalo: 'rgba(168, 109, 245, 0.22)',
  hud: '#e8f1ff',
  hudDim: '#7f92b5',
  hudPanel: 'rgba(9, 14, 27, 0.82)',
  accent: '#5fd6c8',
  danger: '#ff6b4a',
};

export const TUNING = {
  gravity: 44,
  maxFall: 30,
  moveSpeed: 8.4,
  accel: 58,
  friction: 46,
  jump: 14.2,
  halfWide: 0.44,
  halfTall: 0.7,
  reach: 5.4,
  timeLimit: 300,
  shardRadius: 0.85,
  voidMargin: 26,
  cameraLag: 9,
};

export const SHARD_SCORE = 100;
export const TIME_SCORE = 2;
