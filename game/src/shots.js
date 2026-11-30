// The four screenshot scenes, staged from a fixed seed so each render shows the same moment:
// title, gravity sideways with sand pouring, gravity upside down on the island's ceiling, and a win.
import { BLOCK, PLAYER_H, TILE } from './config.js';

const fill = (world, x0, x1, y0, y1, kind) => {
  for (let x = x0; x <= x1; x++) {
    for (let y = y0; y <= y1; y++) world.set(x, y, kind);
  }
};

export function stageShot(game, name) {
  game.startRun(7);

  if (name === 'play') {
    // Gravity sideways: a plank jetty and a heap of loose sand left hanging in the air.
    game.gravity.setIndex(1);
    fill(game.world, 32, 40, 15, 15, BLOCK.PLANK);
    fill(game.world, 31, 31, 11, 14, BLOCK.PLANK);
    fill(game.world, 42, 44, 12, 14, BLOCK.SAND);
    game.player.x = 47 * TILE;
    game.player.y = 13 * TILE;
    game.player.vx = 0;
    game.player.vy = 0;
    game.slot = 2;
    game.collected = 2;
    game.placed = 9;
    game.timeLeft = 236;
    game.camera.snap(game.player, game.gravity);
    game.camera.zoom = 0.84;
    return;
  }

  if (name === 'twist') {
    // Gravity up: the shelf above the island is now the floor, and its underside holds a shard.
    game.gravity.setIndex(2);
    fill(game.world, 35, 38, 11, 14, BLOCK.SAND);
    fill(game.world, 43, 46, 12, 19, BLOCK.SAND);
    fill(game.world, 46, 48, 12, 13, BLOCK.PLANK);
    game.player.x = 41.2 * TILE;
    game.player.y = 11 * TILE + PLAYER_H / 2 + 0.5;
    game.player.vy = -6;
    game.player.grounded = true;
    game.slot = 1;
    game.collected = 3;
    game.placed = 14;
    game.timeLeft = 193;
    game.camera.snap(game.player, game.gravity);
    game.camera.zoom = 0.78;
    game.camera.y -= 40;
    return;
  }

  if (name === 'end') {
    game.collected = game.world.shards.length;
    for (const shard of game.world.shards) shard.taken = true;
    game.placed = 23;
    game.timeLeft = 71;
    game.state = 'won';
    game.finalScore = game.score;
    game.player.x = 30.5 * TILE;
    game.player.y = (game.world.top[30] - 1) * TILE;
    game.slot = 1;
    game.camera.snap(game.player, game.gravity);
    game.camera.zoom = 0.95;
    return;
  }

  game.state = 'title';
}
