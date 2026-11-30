// Tumblequarry's numbers and palette: grid size, block kinds, gravity order, hotbar, clock.
export const TILE = 22;
export const WORLD_COLS = 60;
export const WORLD_ROWS = 44;
export const PLAYER_W = 15;
export const PLAYER_H = 19;
export const WALK_SPEED = 150;
export const JUMP_SPEED = 255;
export const FALL_ACCEL = 780;
export const MAX_FALL = 540;
export const REACH = 4.8 * TILE;
export const ROUND_SECONDS = 300;
export const CANVAS_W = 1280;
export const CANVAS_H = 800;

export const BLOCK = { EMPTY: 0, DIRT: 1, STONE: 2, SAND: 3, PLANK: 4, LAVA: 5, BEDROCK: 6 };
export const SOLID = [false, true, true, true, true, false, true];
export const HOTBAR = [BLOCK.DIRT, BLOCK.STONE, BLOCK.PLANK];
export const HOTBAR_LABELS = ['dirt', 'stone', 'plank'];

// Clockwise on screen: down, left, up, right.
export const GRAVITY = [
  { x: 0, y: 1, label: 'DOWN' },
  { x: -1, y: 0, label: 'LEFT' },
  { x: 0, y: -1, label: 'UP' },
  { x: 1, y: 0, label: 'RIGHT' },
];

export const COLORS = {
  skyTop: '#070b1c',
  skyBottom: '#141d3c',
  star: '#7d88c4',
  dirt: '#5d453b',
  dirtLit: '#77594a',
  stone: '#2f6f6a',
  stoneLit: '#3f8a83',
  stoneDark: '#23514e',
  sand: '#d9a441',
  sandLit: '#f0c063',
  plank: '#a8703f',
  plankLit: '#c88d55',
  lava: '#ff6a3d',
  lavaHot: '#ffd166',
  bedrock: '#1a2030',
  bedrockLit: '#2b3449',
  shard: '#b98cff',
  shardCore: '#f0e6ff',
  player: '#f2c98a',
  playerLit: '#ffe3b0',
  playerDark: '#b87b47',
  visor: '#1d2b4a',
  hud: '#ece9ff',
  hudDim: '#8f8bb5',
  accent: '#7ce0d3',
  bad: '#ff6a6a',
  ink: '#050810',
};
