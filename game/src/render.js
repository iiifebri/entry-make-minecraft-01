// Drawing: a striped dark sky, flat-coloured voxels rotated by the camera, violet shards, the
// digger, and a screen-fixed HUD whose compass arrow swings with every placement.
import { BLOCK, CANVAS_H, CANVAS_W, COLORS, HOTBAR, HOTBAR_LABELS, TILE, WORLD_COLS, WORLD_ROWS } from './config.js';
import { makeRandom } from './random.js';

const BLOCK_FILL = {
  [BLOCK.DIRT]: COLORS.dirt,
  [BLOCK.STONE]: COLORS.stone,
  [BLOCK.SAND]: COLORS.sand,
  [BLOCK.PLANK]: COLORS.plank,
  [BLOCK.BEDROCK]: COLORS.bedrock,
};
const BLOCK_LIT = {
  [BLOCK.DIRT]: COLORS.dirtLit,
  [BLOCK.STONE]: COLORS.stoneLit,
  [BLOCK.SAND]: COLORS.sandLit,
  [BLOCK.PLANK]: COLORS.plankLit,
  [BLOCK.BEDROCK]: COLORS.bedrockLit,
};

const fmtTime = (seconds) => {
  const whole = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(whole / 60);
  const s = whole % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
};

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
    this.ctx = canvas.getContext('2d');
    this.compassAngle = Math.PI / 2;
    const rnd = makeRandom(90210);
    this.stars = Array.from({ length: 150 }, () => ({
      x: rnd.range(0, CANVAS_W),
      y: rnd.range(0, CANVAS_H),
      r: rnd.range(0.5, 1.9),
      speed: rnd.range(0.3, 1.4),
      phase: rnd.range(0, 6.28),
    }));
    this.sky = null;
  }

  draw(game, dt = 1 / 60) {
    const ctx = this.ctx;
    const time = game.elapsed;
    this.drawSky(time);
    game.camera.begin(ctx, CANVAS_W, CANVAS_H);
    this.drawWorld(game, time);
    this.drawShards(game, time);
    this.drawPlayer(game, time);
    this.drawAim(game);
    this.drawRotationRipple(game, time);
    game.camera.end(ctx);

    if (game.state !== 'title') this.drawHud(game, dt);

    if (game.state === 'title') this.drawTitle(game, time);
    else if (game.state === 'paused') this.drawPause();
    else if (game.state === 'won') this.drawWin(game);
    else if (game.state === 'lost') this.drawLose(game);
  }

  drawSky(time) {
    const ctx = this.ctx;
    if (!this.sky) {
      this.sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
      this.sky.addColorStop(0, COLORS.skyTop);
      this.sky.addColorStop(1, COLORS.skyBottom);
    }
    ctx.fillStyle = this.sky;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    for (const star of this.stars) {
      const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(time * star.speed + star.phase));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = COLORS.star;
      ctx.fillRect(star.x, star.y, star.r, star.r);
    }
    ctx.globalAlpha = 1;
  }

  drawWorld(game, time) {
    const ctx = this.ctx;
    const world = game.world;
    const camera = game.camera;
    for (let cy = 0; cy < WORLD_ROWS; cy++) {
      for (let cx = 0; cx < WORLD_COLS; cx++) {
        if (!camera.cellVisible(cx, cy, CANVAS_W, CANVAS_H)) continue;
        const kind = world.get(cx, cy);
        if (kind === BLOCK.EMPTY) continue;
        if (kind === BLOCK.LAVA) this.drawLava(cx, cy, time);
        else this.drawBlock(cx, cy, kind);
      }
    }
  }

  drawBlock(cx, cy, kind) {
    const ctx = this.ctx;
    const x = cx * TILE;
    const y = cy * TILE;
    ctx.fillStyle = BLOCK_FILL[kind];
    ctx.fillRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
    ctx.fillStyle = BLOCK_LIT[kind];
    ctx.fillRect(x + 2, y + 2, TILE - 4, 3);
    ctx.fillRect(x + 2, y + 2, 3, TILE - 4);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(x + 3, y + TILE - 6, TILE - 6, 4);
    const hash = (Math.imul(cx, 73856093) ^ Math.imul(cy, 19349663)) >>> 0;
    if (kind === BLOCK.STONE || kind === BLOCK.BEDROCK) {
      ctx.fillStyle = COLORS.stoneDark;
      ctx.globalAlpha = 0.5;
      ctx.fillRect(x + 6 + (hash % 6), y + 8 + ((hash >> 4) % 7), 3, 3);
      ctx.fillRect(x + 4 + ((hash >> 9) % 8), y + 12 + ((hash >> 12) % 4), 2, 2);
      ctx.globalAlpha = 1;
    } else if (kind === BLOCK.SAND || kind === BLOCK.DIRT) {
      ctx.fillStyle = kind === BLOCK.SAND ? COLORS.sandLit : COLORS.dirtLit;
      ctx.fillRect(x + 5 + (hash % 7), y + 9 + ((hash >> 5) % 6), 3, 2);
    } else if (kind === BLOCK.PLANK) {
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.fillRect(x + 2, y + 8, TILE - 4, 2);
    }
  }

  drawLava(cx, cy, time) {
    const ctx = this.ctx;
    const x = cx * TILE;
    const y = cy * TILE;
    const pulse = 0.5 + 0.5 * Math.sin(time * 3.4 + (cx + cy) * 0.8);
    ctx.fillStyle = COLORS.lava;
    ctx.fillRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
    ctx.fillStyle = COLORS.lavaHot;
    ctx.globalAlpha = 0.25 + pulse * 0.55;
    const size = 5 + pulse * 5;
    ctx.fillRect(x + (TILE - size) / 2 - 3, y + (TILE - size) / 2 + 2, size, size);
    ctx.globalAlpha = 1;
  }

  drawShards(game, time) {
    const ctx = this.ctx;
    for (const shard of game.world.shards) {
      if (shard.taken) continue;
      const bob = Math.sin(time * 2 + shard.bob) * 3;
      ctx.save();
      ctx.translate(shard.x, shard.y);
      ctx.rotate(-game.camera.angle);
      ctx.translate(0, bob);
      ctx.globalAlpha = 0.16 + 0.06 * Math.sin(time * 2.4 + shard.bob);
      ctx.fillStyle = COLORS.shard;
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.rotate(0.5 + Math.sin(time * 0.8 + shard.bob) * 0.25);
      ctx.fillStyle = COLORS.shard;
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(9, 0);
      ctx.lineTo(0, 12);
      ctx.lineTo(-9, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = COLORS.shardCore;
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.lineTo(4, 0);
      ctx.lineTo(0, 5);
      ctx.lineTo(-4, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.restore();
    }
  }

  drawPlayer(game, time) {
    const ctx = this.ctx;
    const p = game.player;
    const bob = Math.sin(p.step * 2) * (p.grounded ? 1.2 : 0);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-game.camera.angle);
    ctx.translate(0, bob);
    // A dark silhouette first, so the digger reads against any block colour.
    ctx.fillStyle = 'rgba(3, 6, 14, 0.55)';
    roundRect(ctx, -11, -12, 22, 22, 6);
    ctx.fill();
    // Feet and body.
    ctx.fillStyle = COLORS.playerDark;
    ctx.fillRect(-7, 5, 5, 6);
    ctx.fillRect(2, 5, 5, 6);
    roundRect(ctx, -9, -10, 18, 17, 4);
    ctx.fillStyle = COLORS.player;
    ctx.fill();
    ctx.fillStyle = COLORS.playerLit;
    ctx.fillRect(-9, -9, 18, 3);
    // Visor, then the lamp over it.
    roundRect(ctx, -6, -4, 12, 7, 2);
    ctx.fillStyle = COLORS.visor;
    ctx.fill();
    ctx.fillStyle = COLORS.accent;
    ctx.globalAlpha = 0.65 + 0.35 * Math.sin(time * 3);
    ctx.fillRect(2, -3, 3, 3);
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  drawAim(game) {
    if (!game.hover || game.state !== 'playing') return;
    const ctx = this.ctx;
    const { cx, cy, reach, inside } = game.hover;
    if (!inside) return;
    const x = cx * TILE;
    const y = cy * TILE;
    const placeable = game.world.get(cx, cy) === BLOCK.EMPTY;
    if (game.player.overlapsCell(cx, cy)) return;
    ctx.lineWidth = 2;
    ctx.strokeStyle = reach ? COLORS.accent : COLORS.bad;
    ctx.globalAlpha = reach ? 0.9 : 0.55;
    ctx.strokeRect(x + 1.5, y + 1.5, TILE - 3, TILE - 3);
    if (reach && placeable) {
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = BLOCK_FILL[HOTBAR[game.slot]];
      ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = COLORS.hud;
      ctx.strokeRect(x + 3.5, y + 3.5, TILE - 7, TILE - 7);
    }
    ctx.globalAlpha = 1;
  }

  drawRotationRipple(game, time) {
    if (game.rotationFlash <= 0) return;
    const ctx = this.ctx;
    const p = game.player;
    const t = 1 - game.rotationFlash;
    ctx.globalAlpha = game.rotationFlash * 0.5;
    ctx.strokeStyle = COLORS.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 18 + t * 70, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  drawHud(game, dt) {
    const ctx = this.ctx;
    const target = game.gravity.compassAngle;
    this.compassAngle += (target - this.compassAngle) * Math.min(1, dt * 9);

    ctx.save();
    // Top bar.
    ctx.fillStyle = 'rgba(6, 10, 24, 0.72)';
    roundRect(ctx, 24, 20, CANVAS_W - 48, 92, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(124, 224, 211, 0.18)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Shards, left.
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '600 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('GRAV-SHARDS', 52, 50);
    const total = game.totalShards;
    for (let i = 0; i < total; i++) {
      const px = 56 + i * 26;
      const py = 78;
      ctx.beginPath();
      ctx.moveTo(px, py - 9);
      ctx.lineTo(px + 7, py);
      ctx.lineTo(px, py + 9);
      ctx.lineTo(px - 7, py);
      ctx.closePath();
      if (i < game.collected) {
        ctx.fillStyle = COLORS.shard;
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(185, 140, 255, 0.4)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    ctx.fillStyle = COLORS.hud;
    ctx.font = '700 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`${game.collected} / ${total}`, 56 + total * 26 + 8, 86);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '600 12px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`SCORE ${game.score}`, 52, 104);

    // Clock, centre.
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '600 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('TIME', CANVAS_W / 2, 50);
    ctx.fillStyle = game.timeLeft < 45 && game.state === 'playing' ? COLORS.bad : COLORS.hud;
    ctx.font = '700 40px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(fmtTime(game.timeLeft), CANVAS_W / 2, 90);

    // Gravity compass, right.
    const compassX = CANVAS_W - 292;
    const compassY = 66;
    ctx.strokeStyle = 'rgba(236, 233, 255, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(compassX, compassY, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(124, 224, 211, 0.2)';
    ctx.beginPath();
    ctx.arc(compassX, compassY, 30, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.strokeStyle = 'rgba(236, 233, 255, 0.22)';
      ctx.beginPath();
      ctx.moveTo(compassX + Math.cos(a) * 24, compassY + Math.sin(a) * 24);
      ctx.lineTo(compassX + Math.cos(a) * 29, compassY + Math.sin(a) * 29);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(compassX, compassY);
    ctx.rotate(this.compassAngle);
    ctx.fillStyle = game.rotationFlash > 0 ? COLORS.accent : COLORS.shardCore;
    ctx.beginPath();
    ctx.moveTo(0, 22);
    ctx.lineTo(-8, 2);
    ctx.lineTo(0, 7);
    ctx.lineTo(8, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '600 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('GRAVITY', compassX + 48, 56);
    ctx.fillStyle = COLORS.accent;
    ctx.font = '700 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(game.gravity.dir.label, compassX + 48, 81);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '600 12px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PLACING TURNS IT ↻', compassX + 48, 100);

    // Hotbar.
    const slotW = 72;
    const gap = 12;
    const totalW = HOTBAR.length * slotW + (HOTBAR.length - 1) * gap;
    const startX = (CANVAS_W - totalW) / 2;
    const startY = CANVAS_H - 148;
    for (let i = 0; i < HOTBAR.length; i++) {
      const x = startX + i * (slotW + gap);
      const chosen = i === game.slot;
      ctx.fillStyle = chosen ? 'rgba(15, 26, 48, 0.95)' : 'rgba(6, 10, 24, 0.78)';
      roundRect(ctx, x, startY, slotW, slotW, 10);
      ctx.fill();
      ctx.strokeStyle = chosen ? COLORS.accent : 'rgba(236, 233, 255, 0.2)';
      ctx.lineWidth = chosen ? 3 : 2;
      ctx.stroke();
      const kind = HOTBAR[i];
      ctx.fillStyle = BLOCK_FILL[kind];
      ctx.fillRect(x + 16, startY + 18, slotW - 32, slotW - 34);
      ctx.fillStyle = BLOCK_LIT[kind];
      ctx.fillRect(x + 18, startY + 20, slotW - 36, 4);
      ctx.fillStyle = chosen ? COLORS.accent : COLORS.hudDim;
      ctx.font = '700 12px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(String(i + 1), x + 7, startY + 15);
      ctx.textAlign = 'center';
      ctx.fillStyle = chosen ? COLORS.hud : COLORS.hudDim;
      ctx.font = '600 11px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText(HOTBAR_LABELS[i].toUpperCase(), x + slotW / 2, startY + slotW + 16);
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(143, 139, 181, 0.9)';
    ctx.font = '600 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('A / D WALK · W JUMP · LEFT CLICK DIG · RIGHT CLICK PLACE · 1-3 BLOCK · R RESTART · ESC PAUSE', CANVAS_W / 2, CANVAS_H - 12);
    ctx.restore();
  }

  drawTitle(game, time) {
    const ctx = this.ctx;
    const shade = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    shade.addColorStop(0, 'rgba(5, 8, 18, 0.84)');
    shade.addColorStop(0.55, 'rgba(5, 8, 18, 0.66)');
    shade.addColorStop(1, 'rgba(5, 8, 18, 0.88)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.accent;
    ctx.font = '700 16px "Trebuchet MS", Verdana, sans-serif';
    ctx.letterSpacing = '8px';
    ctx.fillText('A VOXEL SANDBOX WITH ONE RULE BENT', CANVAS_W / 2, 168);
    ctx.letterSpacing = '0px';

    ctx.font = '900 104px "Arial Black", Impact, sans-serif';
    const wordA = ctx.measureText('TUMBLE').width;
    const wordB = ctx.measureText('QUARRY').width;
    const titleLeft = CANVAS_W / 2 - (wordA + wordB) / 2;
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.hud;
    ctx.fillText('TUMBLE', titleLeft, 286);
    ctx.fillStyle = COLORS.shard;
    ctx.fillText('QUARRY', titleLeft + wordA, 286);
    ctx.textAlign = 'center';

    ctx.fillStyle = COLORS.accent;
    ctx.font = '700 32px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('place a block, gravity turns', CANVAS_W / 2, 344);

    ctx.fillStyle = COLORS.hud;
    ctx.font = '400 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Six grav-shards hide in one floating island. Every block you place steps', CANVAS_W / 2, 402);
    ctx.fillText('gravity 90° clockwise — the island, the sand and you all fall the new way.', CANVAS_W / 2, 430);

    const controls = [
      'A / D  walk   ·   W / SPACE  jump   ·   MOUSE  aim',
      'LEFT CLICK  dig   ·   RIGHT CLICK  place (turns gravity)   ·   1-3  block',
      'R  restart   ·   ESC  pause',
    ];
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '600 17px "Trebuchet MS", Verdana, sans-serif';
    controls.forEach((line, i) => ctx.fillText(line, CANVAS_W / 2, 506 + i * 30));

    const glow = 0.6 + 0.4 * Math.sin(time * 3);
    ctx.fillStyle = `rgba(124, 224, 211, ${glow})`;
    ctx.font = '700 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('CLICK OR PRESS ENTER TO DIG IN', CANVAS_W / 2, 648);

    ctx.fillStyle = 'rgba(143, 139, 181, 0.7)';
    ctx.font = '600 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('5:00 on the clock · lava, the void and time are all out to get you', CANVAS_W / 2, 700);
  }

  panel(shade) {
    const ctx = this.ctx;
    ctx.fillStyle = `rgba(5, 8, 18, ${shade})`;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = 'rgba(10, 17, 36, 0.96)';
    roundRect(ctx, CANVAS_W / 2 - 330, 190, 660, 420, 24);
    ctx.fill();
    ctx.strokeStyle = 'rgba(124, 224, 211, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  drawPause() {
    const ctx = this.ctx;
    this.panel(0.62);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hud;
    ctx.font = '900 72px "Arial Black", Impact, sans-serif';
    ctx.fillText('PAUSED', CANVAS_W / 2, 320);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '600 19px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('ESC to keep digging · R to start over', CANVAS_W / 2, 386);
  }

  drawWin(game) {
    const ctx = this.ctx;
    this.panel(0.72);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.accent;
    ctx.font = '700 15px "Trebuchet MS", Verdana, sans-serif';
    ctx.letterSpacing = '7px';
    ctx.fillText('ALL SIX SHARDS', CANVAS_W / 2, 252);
    ctx.letterSpacing = '0px';
    ctx.fillStyle = COLORS.hud;
    ctx.font = '900 58px "Arial Black", Impact, sans-serif';
    ctx.fillText('QUARRY CLEARED', CANVAS_W / 2, 336);
    for (let i = 0; i < 6; i++) {
      const px = CANVAS_W / 2 - 75 + i * 30;
      const py = 382;
      ctx.beginPath();
      ctx.moveTo(px, py - 11);
      ctx.lineTo(px + 8, py);
      ctx.lineTo(px, py + 11);
      ctx.lineTo(px - 8, py);
      ctx.closePath();
      ctx.fillStyle = COLORS.shard;
      ctx.fill();
    }
    ctx.fillStyle = COLORS.hud;
    ctx.font = '700 46px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`${game.finalScore} POINTS`, CANVAS_W / 2, 470);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '600 19px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`${game.collected} shards × 100  +  ${game.placed} blocks placed  +  ${Math.floor(game.timeLeft)} s left`, CANVAS_W / 2, 512);
    ctx.fillStyle = COLORS.accent;
    ctx.font = '700 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('R — RUN IT AGAIN', CANVAS_W / 2, 572);
  }

  drawLose(game) {
    const ctx = this.ctx;
    this.panel(0.74);
    const titles = {
      lava: ['BURIED IN LAVA', 'You touched the molten rock. It never moves, but gravity does.'],
      void: ['LOST TO THE VOID', 'The island has edges on every side, and gravity found one.'],
      time: ['OUT OF TIME', 'Five minutes of turning the world, and the clock won.'],
    };
    const [title, line] = titles[game.loseReason] || titles.void;
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.bad;
    ctx.font = '700 15px "Trebuchet MS", Verdana, sans-serif';
    ctx.letterSpacing = '7px';
    ctx.fillText('RUN OVER', CANVAS_W / 2, 252);
    ctx.letterSpacing = '0px';
    ctx.fillStyle = COLORS.hud;
    ctx.font = '900 54px "Arial Black", Impact, sans-serif';
    ctx.fillText(title, CANVAS_W / 2, 328);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '600 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(line, CANVAS_W / 2, 380);
    ctx.fillStyle = COLORS.hud;
    ctx.font = '700 30px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`${game.collected} / ${game.totalShards} SHARDS   ·   ${game.finalScore} POINTS`, CANVAS_W / 2, 468);
    ctx.fillStyle = COLORS.accent;
    ctx.font = '700 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('R — TRY AGAIN', CANVAS_W / 2, 556);
  }
}
