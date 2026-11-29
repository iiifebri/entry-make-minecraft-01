// Staged scenes for the four screenshots (and for anyone who opens ?shot=...): each one arranges
// the real game state and then steps the real simulation, so what is captured is the game playing,
// not a painted picture. ?seed=N chooses the world; ?shot=start|play|twist|end chooses the scene.

import { PLANK, STONE } from './config.js';

const IDLE_INPUT = {
  moveX: 0,
  jumpPressed: () => false,
  took: () => false,
  drainClicks: () => ({ dig: false, place: false }),
  pointerSeen: false,
  mouse: { x: 0, y: 0 },
};

function warm(game, seconds) {
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i++) game.update(1 / 60, IDLE_INPUT);
}

function stageTitle(game) {
  game.state = 'title';
  game.previewGravity = 0;
  game.previewTimer = 0;
  game.camera.snap(0);
  game.camera.x = game.player.x + 4;
  game.camera.y = game.player.y - 8.5;
  game.world.set(86, 43, PLANK);
  game.world.set(87, 43, PLANK);
  game.world.set(85, 42, STONE);
  game.camera.shake = 0;
}

function stagePlay(game) {
  game.resetRun();
  game.state = 'play';
  game.gravityIndex = 3; // gravity pulls right, so the island's left cliff is the floor
  game.camera.snap(3);
  game.elapsed = 104;
  game.blocksPlaced = 14;
  game.shards.forEach((shard, i) => {
    shard.taken = i === 0;
  });

  // On the island's left cliff, with the shelf standing in the frame as a wall where it used to be
  // a floor: the clearest proof that the world turned a quarter turn.
  game.player.respawn(46.5, 57.5);
  warm(game, 1.1);

  const px = Math.floor(game.player.x);
  const py = Math.floor(game.player.y);
  game.world.set(px - 1, py - 1, PLANK);
  game.world.set(px - 2, py - 1, PLANK);
  game.world.set(px - 2, py, STONE);
  for (let i = 0; i < 30; i++) {
    game.looseSand.push({
      x: px - 10 + ((i * 7) % 11) * 0.7,
      y: 20 + ((i * 5) % 15) * 0.9,
      vx: 5 + (i % 5),
      vy: 0.4 * (i % 3),
    });
  }
  warm(game, 0.5);
  game.target = { x: px - 2, y: py, reach: true, valid: true };
}

function stageTwist(game) {
  game.resetRun();
  game.state = 'play';
  game.gravityIndex = 2; // gravity pulls up: the underside of a built slab is the floor
  game.camera.snap(2);
  game.elapsed = 168;
  game.blocksPlaced = 21;
  game.shards.forEach((shard, i) => {
    shard.taken = i === 0 || i === 1 || i === 5;
  });

  // A slab built out in open sky, three cells thick: with the camera rolled it is a ceiling the
  // walker stands on, and the island hangs overhead above it.
  const slabLeft = Math.floor(game.world.spawn.x) + 6;
  const slabTop = 34;
  for (let x = slabLeft; x <= slabLeft + 22; x++) {
    for (let y = slabTop; y <= slabTop + 2; y++) {
      game.world.set(x, y, y === slabTop + 2 && x % 4 === 0 ? PLANK : STONE);
    }
  }
  // A stub pillar rising off the slab, so the ceiling reads as a built thing.
  for (let y = slabTop + 3; y <= slabTop + 6; y++) game.world.set(slabLeft + 15, y, PLANK);

  game.player.respawn(slabLeft + 9.5, slabTop + 9);
  // The shard the walker is reaching for: the one that hangs under the spire cap.
  game.shards[4].x = slabLeft + 12.5;
  game.shards[4].y = slabTop + 3.5;
  warm(game, 1.1);

  // Sand near the ceiling falls "down" the screen, which is upward in the world.
  for (let i = 0; i < 26; i++) {
    game.looseSand.push({
      x: slabLeft - 2 + (i % 9) * 1.5,
      y: slabTop + 12 + (i % 6),
      vx: 0.4,
      vy: -7 - (i % 5),
    });
  }
  warm(game, 0.3);
  game.target = { x: slabLeft + 13, y: slabTop + 2, reach: true, valid: true };
}

function stageEnd(game) {
  game.resetRun();
  game.state = 'win';
  game.gravityIndex = 0;
  game.camera.snap(0);
  game.shards.forEach((shard) => {
    shard.taken = true;
  });
  game.blocksPlaced = 27;
  game.elapsed = 138;
  game.player.respawn(game.world.spawn.x, game.world.spawn.y);
  warm(game, 0.2);
}

const STAGES = {
  start: stageTitle,
  play: stagePlay,
  twist: stageTwist,
  end: stageEnd,
};

/** Set the game to a named scene, or leave it on the title for an unknown name. */
export function stageShot(game, name) {
  const stage = STAGES[name];
  if (stage === undefined) {
    stageTitle(game);
    return false;
  }
  stage(game);
  game.frozen = true;
  return true;
}

export const SHOT_NAMES = Object.keys(STAGES);
