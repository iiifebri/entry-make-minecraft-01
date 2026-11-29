// Everything drawn: the sky, the rolling voxel island, shards, loose sand, the walker, the HUD with
// its gravity compass, and the title, pause, win and lose panels. The world is drawn inside the
// camera's rolled transform; the player and the HUD are drawn upright on top of it.

import { VIEW, CELL, BLOCKS, AIR, LAVA, PALETTE, HOTBAR, TUNING, SHARD_SCORE } from './config.js';
import { gravityOf } from './gravity.js';
import { hash2 } from './random.js';

const FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

function font(weight, size) {
  return `${weight} ${size}px ${FONT}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function clockText(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// ---------------------------------------------------------------- sky

export function drawSky(ctx, time, roll) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  // Stars sit in the world's frame, so they sweep around as the camera rolls.
  ctx.save();
  ctx.translate(VIEW.w / 2, VIEW.h / 2);
  ctx.rotate(roll * 0.55);
  for (let i = 0; i < 70; i++) {
    const x = (hash2(i, 1, 11) - 0.5) * 2400;
    const y = (hash2(i, 2, 29) - 0.5) * 1600;
    const twinkle = 0.35 + 0.4 * Math.sin(time * 1.7 + i);
    const r = 1 + hash2(i, 3, 7) * 1.7;
    ctx.globalAlpha = Math.min(0.9, Math.max(0.08, twinkle));
    ctx.fillStyle = i % 5 === 0 ? PALETTE.shard : PALETTE.star;
    ctx.fillRect(x, y, r, r);
  }
  ctx.restore();
  ctx.globalAlpha = 1;

  // Far-off rock silhouettes on their own slower roll, so the frame has depth to turn around in.
  const rocks = [
    { x: 90, y: 150, rx: 120, ry: 70 },
    { x: 1140, y: 210, rx: 95, ry: 58 },
    { x: 830, y: 60, rx: 70, ry: 40 },
    { x: 300, y: 600, rx: 110, ry: 62 },
    { x: 1060, y: 590, rx: 86, ry: 52 },
  ];
  ctx.save();
  ctx.translate(VIEW.w / 2, VIEW.h / 2);
  ctx.rotate(roll * 0.28);
  for (const rock of rocks) {
    const dx = rock.x - VIEW.w / 2;
    const dy = rock.y - VIEW.h / 2;
    ctx.fillStyle = 'rgba(17, 27, 47, 0.9)';
    ctx.beginPath();
    ctx.ellipse(dx, dy, rock.rx, rock.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(45, 110, 110, 0.18)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- world

export function drawTerrain(ctx, game) {
  const { world, camera, time } = game;
  const view = camera.visibleCells();
  const x0 = Math.max(0, view.x0);
  const x1 = Math.min(world.w - 1, view.x1);
  const y0 = Math.max(0, view.y0);
  const y1 = Math.min(world.h - 1, view.y1);

  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const id = world.get(x, y);
      if (id === AIR) continue;
      const block = BLOCKS[id];
      if (id === LAVA) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 5 + (x + y) * 0.7);
        ctx.fillStyle = '#c93a16';
        ctx.fillRect(x, y, 1, 1);
        ctx.fillStyle = pulse > 0.5 ? '#ff8a3d' : '#f4562a';
        ctx.fillRect(x + 0.12, y + 0.12, 0.76, 0.76);
        ctx.fillStyle = '#ffdf9a';
        ctx.fillRect(x + 0.28 + pulse * 0.1, y + 0.3 + pulse * 0.12, 0.22, 0.22);
        continue;
      }
      ctx.fillStyle = block.color;
      ctx.fillRect(x, y, 1, 1);
      // Two shading strips in world space, so light stays put while the camera rolls.
      ctx.fillStyle = block.edge;
      ctx.fillRect(x, y + 0.86, 1, 0.14);
      ctx.fillRect(x + 0.86, y, 0.14, 1);
      if (hash2(x, y, 5) > 0.55) {
        const ox = 0.16 + hash2(x, y, 13) * 0.5;
        const oy = 0.16 + hash2(x, y, 17) * 0.45;
        ctx.fillStyle = block.speck;
        ctx.globalAlpha = 0.55;
        ctx.fillRect(x + ox, y + oy, 0.16, 0.16);
        ctx.globalAlpha = 1;
      }
    }
  }
}

export function drawShards(ctx, game) {
  for (const shard of game.shards) {
    if (shard.taken) continue;
    const bob = Math.sin(game.time * 2.4 + shard.x * 0.6) * 0.12;
    const cx = shard.x;
    const cy = shard.y + bob;
    const glow = ctx.createRadialGradient(cx, cy, 0.05, cx, cy, 1.5);
    glow.addColorStop(0, 'rgba(168, 109, 245, 0.55)');
    glow.addColorStop(1, 'rgba(168, 109, 245, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 1.6, cy - 1.6, 3.2, 3.2);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(game.time * 1.4);
    ctx.fillStyle = PALETTE.shard;
    ctx.strokeStyle = PALETTE.shardLight;
    ctx.lineWidth = 0.08;
    ctx.beginPath();
    ctx.moveTo(0, -0.42);
    ctx.lineTo(0.32, 0);
    ctx.lineTo(0, 0.42);
    ctx.lineTo(-0.32, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.shardLight;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(-0.09, -0.17, 0.1, 0.34);
    ctx.globalAlpha = 1;
    ctx.restore();
  }
}

export function drawLooseSand(ctx, game) {
  for (const grain of game.looseSand) {
    ctx.fillStyle = BLOCKS[3].color;
    ctx.fillRect(grain.x - 0.26, grain.y - 0.26, 0.52, 0.52);
    ctx.fillStyle = BLOCKS[3].speck;
    ctx.fillRect(grain.x - 0.16, grain.y - 0.16, 0.2, 0.2);
  }
}

export function drawBursts(ctx, game) {
  for (const burst of game.bursts) {
    ctx.globalAlpha = Math.max(0, Math.min(1, burst.life / burst.max));
    ctx.fillStyle = burst.color;
    ctx.fillRect(burst.x - 0.12, burst.y - 0.12, 0.24, 0.24);
  }
  ctx.globalAlpha = 1;
}

export function drawTarget(ctx, game) {
  if (!game.target || game.state !== 'play') return;
  const { x, y } = game.target;
  ctx.strokeStyle = game.target.valid ? PALETTE.accent : PALETTE.danger;
  ctx.lineWidth = 0.09;
  ctx.globalAlpha = 0.9;
  ctx.strokeRect(x + 0.06, y + 0.06, 0.88, 0.88);
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- the walker

export function drawPlayer(ctx, game) {
  const p = game.camera.worldToScreen(game.player.x, game.player.y);
  const w = CELL * 0.88;
  const h = CELL * 1.4;
  const bob = Math.sin(game.player.stepPhase) * 2;

  ctx.save();
  ctx.translate(p.x, p.y + bob * 0.25);

  // Feet glow, always on the gravity side of the body on screen: screen-down.
  const glow = ctx.createRadialGradient(0, h * 0.42, 2, 0, h * 0.42, w * 0.95);
  glow.addColorStop(0, 'rgba(255, 209, 102, 0.30)');
  glow.addColorStop(1, 'rgba(255, 209, 102, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-w, h * 0.42 - w, w * 2, w * 1.4);

  // Backpack and body.
  ctx.fillStyle = PALETTE.playerDark;
  roundRect(ctx, -w / 2 - 3, -h / 2 + 6, w * 0.34, h * 0.52, 5);
  ctx.fill();

  ctx.fillStyle = PALETTE.player;
  roundRect(ctx, -w / 2, -h / 2, w, h, 7);
  ctx.fill();
  ctx.strokeStyle = PALETTE.playerDark;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Helmet band and visor, on the facing side.
  ctx.fillStyle = PALETTE.playerTrim;
  roundRect(ctx, -w / 2 + 4, -h / 2 + 7, w - 8, h * 0.2, 4);
  ctx.fill();
  ctx.fillStyle = '#233247';
  ctx.fillRect(-w / 2 + 6 + (game.player.face > 0 ? w - 20 : 2), -h / 2 + 11, 10, h * 0.09);

  // Two stubby legs, swinging with the walk.
  ctx.fillStyle = PALETTE.playerDark;
  const swing = Math.sin(game.player.stepPhase) * 3;
  ctx.fillRect(-w * 0.34, h / 2 - 5, w * 0.26, 7 + swing);
  ctx.fillRect(w * 0.08, h / 2 - 5, w * 0.26, 7 - swing);
  ctx.restore();
}

// ---------------------------------------------------------------- HUD

function drawShardPips(ctx, x, y, count, total) {
  for (let i = 0; i < total; i++) {
    const cx = x + i * 26;
    ctx.beginPath();
    ctx.moveTo(cx, y - 9);
    ctx.lineTo(cx + 8, y);
    ctx.lineTo(cx, y + 9);
    ctx.lineTo(cx - 8, y);
    ctx.closePath();
    if (i < count) {
      ctx.fillStyle = PALETTE.shard;
      ctx.fill();
    }
    ctx.strokeStyle = i < count ? PALETTE.shardLight : 'rgba(168,109,245,0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawCompass(ctx, cx, cy, game) {
  const g = gravityOf(game.gravityIndex);
  const radius = 33;
  ctx.save();
  ctx.translate(cx, cy);

  ctx.fillStyle = PALETTE.hudPanel;
  ctx.beginPath();
  ctx.arc(0, 0, radius + 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(95, 214, 200, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Four ticks: the four directions gravity can point in the world.
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 - Math.PI / 2;
    ctx.strokeStyle = 'rgba(232, 241, 255, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (radius - 5), Math.sin(a) * (radius - 5));
    ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
    ctx.stroke();
  }

  // The needle points at world gravity: it swings a quarter turn on every placement.
  const angle = Math.atan2(g.y, g.x) + Math.PI / 2;
  ctx.save();
  ctx.rotate(angle);
  ctx.fillStyle = PALETTE.accent;
  ctx.beginPath();
  ctx.moveTo(0, -radius + 4);
  ctx.lineTo(8, 6);
  ctx.lineTo(0, 1);
  ctx.lineTo(-8, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = PALETTE.hud;
  ctx.beginPath();
  ctx.arc(0, 0, 3, 0, Math.PI * 2);
  ctx.fill();

  // A pale dot for the world's "up", so the dial reads as orientation, not decoration.
  ctx.fillStyle = 'rgba(255,209,102,0.85)';
  ctx.beginPath();
  ctx.arc(-g.x * (radius - 12), -g.y * (radius - 12), 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = PALETTE.hud;
  ctx.font = font(700, 12);
  ctx.textAlign = 'center';
  ctx.fillText('GRAVITY', cx, cy + radius + 30);
  ctx.fillStyle = PALETTE.accent;
  ctx.font = font(700, 14);
  ctx.fillText(g.name.toUpperCase(), cx, cy + radius + 47);
  ctx.textAlign = 'left';
}

function drawHotbar(ctx, game) {
  const slots = HOTBAR.length;
  const size = 54;
  const gap = 10;
  const totalW = slots * size + (slots - 1) * gap;
  const x0 = VIEW.w / 2 - totalW / 2;
  const y = VIEW.h - 84;

  for (let i = 0; i < slots; i++) {
    const x = x0 + i * (size + gap);
    const id = HOTBAR[i];
    ctx.fillStyle = i === game.hotbar ? 'rgba(95, 214, 200, 0.18)' : PALETTE.hudPanel;
    roundRect(ctx, x, y, size, size, 9);
    ctx.fill();
    ctx.strokeStyle = i === game.hotbar ? PALETTE.accent : 'rgba(232,241,255,0.2)';
    ctx.lineWidth = i === game.hotbar ? 2.5 : 1.5;
    ctx.stroke();

    ctx.fillStyle = BLOCKS[id].color;
    roundRect(ctx, x + 12, y + 12, size - 24, size - 24, 4);
    ctx.fill();
    ctx.fillStyle = BLOCKS[id].edge;
    ctx.fillRect(x + 12, y + size - 18, size - 24, 6);

    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = font(700, 12);
    ctx.fillText(String(i + 1), x + 6, y + 14);
    ctx.fillStyle = PALETTE.hud;
    ctx.font = font(600, 10);
    ctx.textAlign = 'center';
    ctx.fillText(BLOCKS[id].name.toUpperCase(), x + size / 2, y + size + 15);
    ctx.textAlign = 'left';
  }
}

export function drawHud(ctx, game) {
  // Wordmark.
  ctx.fillStyle = PALETTE.hud;
  ctx.font = font(800, 22);
  ctx.fillText('TUMBLEQUARRY', 34, 48);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = font(600, 12);
  ctx.fillText('EVERY BLOCK TURNS GRAVITY', 34, 66);

  // Shard tally.
  drawShardPips(ctx, 46, 100, game.shardCount(), game.shards.length);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = font(700, 18);
  ctx.fillText(`${game.shardCount()}/${game.shards.length}`, 200, 106);

  // Clock, middle top, with a colour shift when it gets tight.
  const left = game.timeLeft();
  ctx.textAlign = 'center';
  ctx.fillStyle = left < 45 ? PALETTE.danger : PALETTE.hud;
  ctx.font = font(800, 30);
  ctx.fillText(clockText(left), VIEW.w / 2, 52);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = font(600, 11);
  ctx.fillText('TIME', VIEW.w / 2, 68);
  ctx.textAlign = 'left';

  drawCompass(ctx, VIEW.w - 92, 76, game);
  drawHotbar(ctx, game);

  // Score, bottom left.
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = font(600, 12);
  ctx.fillText('SCORE', 34, VIEW.h - 74);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = font(800, 26);
  ctx.fillText(String(game.score()), 34, VIEW.h - 46);

  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = font(600, 12);
  ctx.textAlign = 'right';
  ctx.fillText('LMB DIG  ·  RMB PLACE + TURN', VIEW.w - 34, VIEW.h - 46);
  ctx.textAlign = 'left';
}

export function drawVignette(ctx) {
  const v = ctx.createRadialGradient(VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.45, VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(3,6,14,0.72)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

// ---------------------------------------------------------------- overlays

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8, 13, 25, 0.92)';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(95, 214, 200, 0.3)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function turningDiagram(ctx, cx, cy, active) {
  const labels = ['DOWN', 'LEFT', 'UP', 'RIGHT'];
  for (let i = 0; i < 4; i++) {
    const x = cx + (i - 1.5) * 106;
    const on = i === active;
    ctx.fillStyle = on ? 'rgba(95,214,200,0.2)' : 'rgba(255,255,255,0.04)';
    roundRect(ctx, x - 49, cy - 24, 98, 48, 11);
    ctx.fill();
    ctx.strokeStyle = on ? PALETTE.accent : 'rgba(232,241,255,0.16)';
    ctx.lineWidth = on ? 2.5 : 1.5;
    ctx.stroke();

    const g = gravityOf(i);
    ctx.save();
    ctx.translate(x - 28, cy);
    ctx.rotate(Math.atan2(g.y, g.x) - Math.PI / 2);
    ctx.fillStyle = on ? PALETTE.accent : PALETTE.hudDim;
    ctx.beginPath();
    ctx.moveTo(0, 9);
    ctx.lineTo(6, -6);
    ctx.lineTo(0, -2);
    ctx.lineTo(-6, -6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = on ? PALETTE.hud : PALETTE.hudDim;
    ctx.font = font(700, 11);
    ctx.textAlign = 'center';
    ctx.fillText(labels[i], x + 12, cy + 4);
    ctx.textAlign = 'left';
    if (i < 3) {
      ctx.fillStyle = 'rgba(232,241,255,0.35)';
      ctx.font = font(700, 16);
      ctx.fillText('\u203A', x + 55, cy + 6);
    }
  }
}

export function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(5, 9, 19, 0.62)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  const cx = VIEW.w / 2;
  ctx.textAlign = 'center';

  ctx.fillStyle = PALETTE.shard;
  ctx.font = font(700, 14);
  ctx.fillText('A FLOATING QUARRY WITH A BAD HABIT', cx, 176);

  ctx.fillStyle = PALETTE.hud;
  ctx.font = font(900, 96);
  ctx.fillText('TUMBLEQUARRY', cx, 268);

  ctx.strokeStyle = 'rgba(95,214,200,0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 320, 292);
  ctx.lineTo(cx - 40, 292);
  ctx.moveTo(cx + 40, 292);
  ctx.lineTo(cx + 320, 292);
  ctx.stroke();

  ctx.fillStyle = PALETTE.player;
  ctx.font = font(700, 26);
  ctx.fillText('every block you place turns gravity', cx, 336);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = font(600, 16);
  ctx.fillText('90° CLOCKWISE — DOWN, LEFT, UP, RIGHT', cx, 364);

  turningDiagram(ctx, cx, 424, game.state === 'title' ? game.previewGravity : game.gravityIndex);

  ctx.fillStyle = PALETTE.hud;
  ctx.font = font(700, 16);
  ctx.fillText('COLLECT 6 GRAV-SHARDS IN 5:00 — TWO ARE ONLY REACHED UPSIDE DOWN', cx, 492);

  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = font(600, 15);
  ctx.fillText('A / D  walk      W / SPACE  jump      LEFT CLICK  dig      RIGHT CLICK  place + turn', cx, 536);
  ctx.fillText('1-3  dirt · stone · plank        R  restart        ESC  pause', cx, 560);

  const pulse = 0.6 + 0.4 * Math.sin(game.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.accent;
  ctx.font = font(800, 22);
  ctx.fillText('CLICK OR PRESS ENTER TO DIG IN', cx, 632);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

export function drawEnd(ctx, game) {
  ctx.fillStyle = 'rgba(4, 8, 17, 0.78)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  const won = game.state === 'win';
  const cx = VIEW.w / 2;
  const y0 = 118;
  panel(ctx, cx - 330, y0, 660, 470);

  ctx.textAlign = 'center';
  ctx.fillStyle = won ? PALETTE.shard : PALETTE.danger;
  ctx.font = font(800, 16);
  ctx.fillText(won ? 'THE QUARRY IS YOURS' : 'RUN OVER', cx, y0 + 52);

  ctx.fillStyle = PALETTE.hud;
  ctx.font = font(900, 62);
  ctx.fillText(won ? 'ALL SIX SHARDS' : game.loseReason, cx, y0 + 122);

  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = font(600, 16);
  ctx.fillText(won ? 'You built through all four gravities. Gravity behaves now.' : game.loseHint, cx, y0 + 158);

  const rows = [
    ['SHARDS', `${game.shardCount()} / ${game.shards.length}`, PALETTE.shard],
    ['BLOCKS PLACED', String(game.blocksPlaced), PALETTE.accent],
    ['TIME LEFT', clockText(game.timeLeft()), PALETTE.player],
    ['SCORE', String(game.score()), PALETTE.hud],
  ];
  rows.forEach((row, i) => {
    const y = y0 + 212 + i * 44;
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = font(600, 15);
    ctx.fillText(row[0], cx - 250, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = row[2];
    ctx.font = font(800, 24);
    ctx.fillText(row[1], cx + 250, y);
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hud;
  ctx.font = font(700, 18);
  ctx.fillText(won ? 'SHARDS ×100 + BLOCKS + TIME ×2' : 'LAVA, THE VOID AND THE CLOCK ALL END A RUN', cx, y0 + 414);

  ctx.fillStyle = PALETTE.accent;
  ctx.font = font(800, 20);
  ctx.fillText('PRESS R TO RUN IT AGAIN', cx, y0 + 452);
  ctx.textAlign = 'left';
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(4, 8, 17, 0.7)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hud;
  ctx.font = font(900, 64);
  ctx.fillText('PAUSED', VIEW.w / 2, VIEW.h / 2 - 10);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = font(600, 18);
  ctx.fillText('ESC to resume · R to restart', VIEW.w / 2, VIEW.h / 2 + 34);
  ctx.textAlign = 'left';
}

export { SHARD_SCORE, TUNING };
