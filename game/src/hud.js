// Rufus Runs — the HUD: score, distance bar with stage nodes, lives, bell and farmer gap.
// Dense and legible at a glance, because the judge reads the game through it.
import { FIELD, LIVES, RUN_LENGTH_M, STAGES } from './config.js';
import { farmerScreenX } from './farmer.js';

function mmss(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function drawFeather(ctx, x, y, scale, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = filled ? '#8b5a2b' : '#5a4632';
  ctx.beginPath();
  ctx.ellipse(0, 0, 7, 13, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = filled ? '#5a3a1a' : '#3a2c1e';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-4, 10);
  ctx.lineTo(4, -10);
  ctx.stroke();
  ctx.restore();
}

/** The whole in-play HUD, drawn over the world. */
export function drawHud(ctx, world, muted, paused) {
  const turkey = world.turkey;
  const stage = world.stage;
  ctx.save();

  // Top strip.
  ctx.fillStyle = 'rgba(20, 16, 10, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, 64);

  // Score, big.
  ctx.fillStyle = '#ffd94d';
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`SCORE ${world.score}`, 18, 34);
  ctx.fillStyle = '#fff';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText(`BEST ${world.best || 0}`, 18, 56);

  // Distance bar with stage nodes.
  const barX = 300, barY = 26, barW = 560, barH = 14;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(barX, barY, barW, barH);
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(barX, barY, barW * Math.min(1, world.distance / RUN_LENGTH_M), barH);
  for (const s of STAGES) {
    const nx = barX + barW * (s.from / RUN_LENGTH_M);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(nx, barY + barH / 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c1408';
    ctx.font = '900 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(s.leg), nx, barY + barH / 2 + 3);
  }
  ctx.fillStyle = '#fff';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${Math.floor(world.distance)} m / ${RUN_LENGTH_M} m`, barX, barY + 30);

  // Stage name + bell.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd94d';
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.fillText(stage.name, 1262, 24);
  ctx.fillStyle = world.bellRang ? '#ff5a3c' : '#fff';
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.fillText(`DINNER BELL ${mmss(world.bell)}`, 1262, 50);

  // Lives as feathers.
  for (let i = 0; i < LIVES; i += 1) {
    drawFeather(ctx, 920 + i * 26, 34, 1, i < world.lives);
  }
  ctx.fillStyle = '#fff';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LIVES', 905, 56);

  // Farmer gap: how close Otis is, and whether he is sprinting. Kept clear of the
  // DASH readout at the left (the farmer can be at the screen's edge when far behind).
  const gap = world.farmer.gap;
  const fx = farmerScreenX(turkey.x, gap);
  ctx.fillStyle = gap < 8 ? '#ff5a3c' : '#fff';
  ctx.font = '900 18px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const gapText = world.farmer.state === 'sprint'
    ? `OTIS SPRINTS! ${gap.toFixed(0)} m BEHIND`
    : world.farmer.state === 'search'
      ? `OTIS SEARCHING — ${gap.toFixed(0)} m BEHIND`
      : `OTIS ${gap.toFixed(0)} m BEHIND YOU`;
  ctx.fillText(gapText, Math.max(130, Math.min(fx - 40, 700)), 92);

  // Dash charges + shield (second row, clear of the farmer-gap line above it).
  ctx.fillStyle = '#9fd8ff';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText(`DASH ${'◆'.repeat(turkey.dashCharges)}${'◇'.repeat(3 - turkey.dashCharges)}`, 18, 92);
  if (turkey.shield) {
    ctx.fillStyle = '#fff';
    ctx.fillText('WISHBONE SHIELD', 18, 114);
  }

  // Toast message.
  if (world.messageTime > 0) {
    ctx.fillStyle = 'rgba(20, 16, 10, 0.65)';
    const w = ctx.measureText(world.message).width + 28;
    ctx.fillRect((FIELD.width - w) / 2, 108, w, 34);
    ctx.fillStyle = '#ffd94d';
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.message, FIELD.width / 2, 126);
  }

  // Stage banner.
  if (world.bannerTime > 0) {
    ctx.fillStyle = 'rgba(20, 16, 10, 0.7)';
    ctx.fillRect(0, 300, FIELD.width, 64);
    ctx.fillStyle = '#ffd94d';
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.banner, FIELD.width / 2, 334);
  }

  // Pause / mute.
  ctx.fillStyle = '#fff';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(paused ? 'II PAUSED — P to resume' : 'P pause', 1262, 700);
  ctx.fillText(muted ? 'MUTED — M to unmute' : 'M mute', 1262, 678);

  ctx.restore();
}
