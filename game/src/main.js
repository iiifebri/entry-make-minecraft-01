// Boot: build the game, wire the input, run a fixed 60 Hz simulation and draw every frame. A
// ?shot= query stages one screenshot scene and stops the clock, and ?seed= picks the world.

import { VIEW, HOTBAR } from './config.js';
import { Game } from './game.js';
import { Input } from './input.js';
import { stageShot } from './shots.js';
import {
  drawSky,
  drawTerrain,
  drawShards,
  drawLooseSand,
  drawBursts,
  drawTarget,
  drawPlayer,
  drawVignette,
  drawHud,
  drawTitle,
  drawEnd,
  drawPause,
} from './render.js';

const canvas = document.getElementById('stage');
canvas.width = VIEW.w;
canvas.height = VIEW.h;
const ctx = canvas.getContext('2d', { alpha: false });

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '7', 10);
const seed = Number.isFinite(seedParam) ? seedParam : 7;
const shotName = params.get('shot');

const game = new Game(seed);
const input = new Input(canvas);
window.__tumblequarry = game;
window.__tumblequarryInput = input;

function renderFrame() {
  drawSky(ctx, game.time, game.camera.angle);

  game.camera.apply(ctx);
  drawTerrain(ctx, game);
  drawShards(ctx, game);
  drawLooseSand(ctx, game);
  drawBursts(ctx, game);
  drawTarget(ctx, game);
  ctx.restore();

  drawPlayer(ctx, game);
  drawVignette(ctx);

  if (game.state !== 'title') drawHud(ctx, game);
  if (game.state === 'title') drawTitle(ctx, game);
  if (game.state === 'win' || game.state === 'lose') drawEnd(ctx, game);
  if (game.state === 'paused') drawPause(ctx);
}

function step(dt) {
  if (game.state === 'title') {
    const clicks = input.drainClicks();
    if (input.took('Enter') || input.took(' ') || clicks.dig || clicks.place) {
      game.startRun();
    }
  } else if (game.state === 'paused') {
    if (input.took('Escape') || input.took('p')) game.togglePause();
    if (input.took('r')) game.restart();
  } else if (game.state === 'win' || game.state === 'lose') {
    if (input.took('r') || input.took('Enter')) game.restart();
  } else {
    if (input.took('Escape') || input.took('p')) game.togglePause();
    if (input.took('r')) game.restart();
    for (let i = 0; i < HOTBAR.length; i++) {
      if (input.took(String(i + 1))) game.hotbar = i;
    }
    if (input.took('m')) game.sound.muted = !game.sound.muted;
  }

  if (game.state !== 'paused') game.update(dt, input);
  input.endStep();
}

if (shotName !== null) {
  // A screenshot scene: staged state, one deterministic render, then the page says it is ready.
  stageShot(game, shotName);
  renderFrame();
  window.__shotReady = true;
} else {
  let previous = performance.now();
  let accumulator = 0;
  const STEP = 1 / 60;

  const frame = (now) => {
    const elapsed = Math.min(0.25, (now - previous) / 1000);
    previous = now;
    accumulator += elapsed;
    let steps = 0;
    while (accumulator >= STEP && steps < 6) {
      step(STEP);
      accumulator -= STEP;
      steps += 1;
    }
    renderFrame();
    window.requestAnimationFrame(frame);
  };

  window.requestAnimationFrame(frame);
}
