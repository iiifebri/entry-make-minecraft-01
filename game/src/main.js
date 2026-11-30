// Bootstrap: one canvas, the game, and a requestAnimationFrame loop. `?shot=start|play|twist|end`
// stages a screenshot scene and raises window.__shotReady once a few real frames have drawn.
import { Game } from './game.js';
import { Input } from './input.js';
import { Renderer } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const renderer = new Renderer(canvas);
const input = new Input(canvas);
const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? Math.floor(seedParam) : 7;
const game = new Game(seed);
const shot = params.get('shot');
if (shot) {
  stageShot(game, shot);
  game.shotMode = true;
}
// A handle for the console and for playtesting: the whole run is one object.
window.tumblequarry = game;

let previous = performance.now();
let frames = 0;
function frame(now) {
  const dt = Math.min((now - previous) / 1000, 0.05);
  previous = now;
  game.update(dt, input, game.shotMode);
  renderer.draw(game, dt);
  frames += 1;
  if (shot && frames === 4) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
