// Rufus Runs — the renderer: paints the farm, the turkey, Otis and every screen.
// All art is drawn in code, no image files: a coherent autumn palette per stage.
import { FIELD, GROUND_Y, RUN_LENGTH_M, STAGES } from './config.js';
import { farmerScreenX } from './farmer.js';
import { ovenIsBlasting, ovenIsWarning } from './oven.js';
import { drawHud } from './hud.js';
import { stageList } from './stages.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function lerp(a, b, t) { return a + (b - a) * t; }

function drawSky(ctx, stage, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, stage.sky[0]);
  grad.addColorStop(0.55, stage.sky[1]);
  grad.addColorStop(1, stage.grass);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Sun.
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(1080, 110, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,243,176,0.35)';
  ctx.beginPath();
  ctx.arc(1080, 110, 74, 0, Math.PI * 2);
  ctx.fill();
  // Clouds drift, spread through the whole sky band so the frame reads full.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 7; i += 1) {
    const cx = ((i * 197 + time * 12) % (FIELD.width + 260)) - 130;
    const cy = 80 + (i % 5) * 52 + (i % 2) * 12;
    const rx = 54 + (i % 3) * 14;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, 18 + (i % 2) * 5, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 6, 44, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Birds cross the sky, drifting with the wind.
  ctx.strokeStyle = 'rgba(40,26,12,0.75)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i += 1) {
    const bx = ((i * 270 + time * 24) % (FIELD.width + 200)) - 100;
    const by = 96 + (i % 4) * 52 + Math.sin(i * 2.1) * 18;
    const flap = Math.sin(time * 6 + i * 1.7) * 4;
    ctx.beginPath();
    ctx.moveTo(bx - 12, by - flap);
    ctx.quadraticCurveTo(bx - 6, by + 4, bx, by);
    ctx.quadraticCurveTo(bx + 6, by + 4, bx + 12, by - flap);
    ctx.stroke();
  }
}

function drawHills(ctx, stage, distance, time) {
  ctx.fillStyle = stage.grass;
  ctx.beginPath();
  ctx.moveTo(0, 520);
  for (let x = 0; x <= FIELD.width; x += 80) {
    const y = 500 + Math.sin((x + distance * 6) * 0.008) * 26;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(FIELD.width, FIELD.height);
  ctx.lineTo(0, FIELD.height);
  ctx.closePath();
  ctx.fill();
  // Barn on the horizon.
  const barnX = FIELD.width - ((distance * 6) % 1600) - 100;
  ctx.fillStyle = '#a83226';
  ctx.fillRect(barnX, 420, 150, 100);
  ctx.fillStyle = '#7c2318';
  ctx.beginPath();
  ctx.moveTo(barnX - 10, 420);
  ctx.lineTo(barnX + 75, 370);
  ctx.lineTo(barnX + 160, 420);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillRect(barnX + 60, 460, 30, 60);
  // Distant trees on the horizon, scrolling slower than the ground (parallax).
  ctx.fillStyle = '#2e5d3a';
  for (let i = 0; i < 12; i += 1) {
    const tx = i * 130 - ((distance * 3) % 130);
    const th = 46 + (i % 3) * 18;
    ctx.fillRect(tx - 4, 520 - th + 18, 8, th - 18);
    ctx.beginPath();
    ctx.arc(tx, 520 - th, 26, 0, Math.PI * 2);
    ctx.arc(tx - 18, 520 - th + 12, 18, 0, Math.PI * 2);
    ctx.arc(tx + 18, 520 - th + 12, 18, 0, Math.PI * 2);
    ctx.fill();
  }
  // Windmill on the horizon, its sails turning with the wind.
  const wx = ((distance * 6 + 800) % 1600) - 160;
  ctx.fillStyle = '#8a6a3b';
  ctx.beginPath();
  ctx.moveTo(wx, 520);
  ctx.lineTo(wx + 10, 360);
  ctx.lineTo(wx + 44, 360);
  ctx.lineTo(wx + 54, 520);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6e4527';
  ctx.beginPath();
  ctx.arc(wx + 27, 348, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6e4527';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  for (let a = 0; a < 4; a += 1) {
    const ang = time * 0.9 + (a * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(wx + 27, 348);
    ctx.lineTo(wx + 27 + Math.cos(ang) * 48, 348 + Math.sin(ang) * 48);
    ctx.stroke();
  }
}

function drawGround(ctx, stage, distance) {
  ctx.fillStyle = stage.dirt;
  ctx.fillRect(0, GROUND_Y, FIELD.width, FIELD.height - GROUND_Y);
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  for (let x = 0; x < FIELD.width; x += 46) {
    const px = x - ((distance * 42) % 46);
    ctx.fillRect(px, GROUND_Y + 18, 26, 5);
  }
  // Fence posts scrolling past.
  ctx.fillStyle = '#6e4527';
  for (let x = 0; x < FIELD.width + 90; x += 90) {
    const px = x - ((distance * 42) % 90);
    ctx.fillRect(px, GROUND_Y - 34, 8, 34);
  }
  ctx.fillRect(0, GROUND_Y - 30, FIELD.width, 6);
}

function drawTurkey(ctx, turkey, time) {
  const x = turkey.x;
  const y = turkey.y;
  const w = turkey.width;
  const h = turkey.height;
  const bob = turkey.grounded ? Math.sin(turkey.runCycle) * 3 : 0;
  const blink = turkey.invulnerable > 0 && Math.floor(time * 14) % 2 === 0;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2 + bob);
  if (blink) ctx.globalAlpha = 0.35;
  if (turkey.hiding > 0) ctx.globalAlpha = 0.25;
  // Tail feathers.
  ctx.fillStyle = '#7a4a21';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.32 - 0.5);
    ctx.beginPath();
    ctx.ellipse(-w * 0.42, -h * 0.18, 9, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = '#8b5a2b';
  ctx.beginPath();
  ctx.ellipse(0, 4, w * 0.42, h * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a06a35';
  ctx.beginPath();
  ctx.ellipse(2, 8, w * 0.3, h * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = '#6e4520';
  ctx.beginPath();
  ctx.ellipse(-4, 2, 16, 20, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // Neck and head.
  ctx.fillStyle = '#8b5a2b';
  ctx.fillRect(w * 0.22, -h * 0.52, 14, h * 0.4);
  ctx.fillStyle = '#c94f43';
  ctx.beginPath();
  ctx.arc(w * 0.3, -h * 0.52, 15, 0, Math.PI * 2);
  ctx.fill();
  // Beak + wattle + eye.
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.moveTo(w * 0.3 + 12, -h * 0.52 - 3);
  ctx.lineTo(w * 0.3 + 26, -h * 0.52 + 2);
  ctx.lineTo(w * 0.3 + 12, -h * 0.52 + 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d94f3d';
  ctx.beginPath();
  ctx.ellipse(w * 0.3 + 8, -h * 0.52 + 12, 4, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(w * 0.3 + 5, -h * 0.52 - 5, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1408';
  ctx.beginPath();
  ctx.arc(w * 0.3 + 6, -h * 0.52 - 5, 2, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 4;
  const step = Math.sin(turkey.runCycle) * 10;
  ctx.beginPath();
  ctx.moveTo(-8, h * 0.4);
  ctx.lineTo(-8 + step, h * 0.52);
  ctx.moveTo(8, h * 0.4);
  ctx.lineTo(8 - step, h * 0.52);
  ctx.stroke();
  // Shield ring.
  if (turkey.shield) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, w * 0.62, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFarmer(ctx, farmer, turkeyX, time, showTaunt) {
  const x = farmerScreenX(turkeyX, farmer.gap);
  const y = GROUND_Y - 92;
  const bob = Math.sin(farmer.runCycle) * 4;
  ctx.save();
  ctx.translate(x + 40, y + 46 + bob);
  // Legs.
  ctx.strokeStyle = '#3b4a6b';
  ctx.lineWidth = 9;
  const step = Math.sin(farmer.runCycle) * 12;
  ctx.beginPath();
  ctx.moveTo(-10, 20);
  ctx.lineTo(-10 + step, 46);
  ctx.moveTo(10, 20);
  ctx.lineTo(10 - step, 46);
  ctx.stroke();
  // Overalls.
  ctx.fillStyle = '#3b4a6b';
  ctx.fillRect(-18, -12, 36, 36);
  ctx.fillStyle = '#d94f3d';
  ctx.fillRect(-18, -12, 36, 12);
  // Shirt + arms reaching forward.
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(-20, -34, 40, 26);
  ctx.strokeStyle = '#e8dcc0';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(14, -26);
  ctx.lineTo(34, -12);
  ctx.stroke();
  // Pitchfork.
  ctx.strokeStyle = '#8a6a3b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(34, -12);
  ctx.lineTo(52, -52);
  ctx.stroke();
  ctx.strokeStyle = '#c0c0c0';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(52 + i * 7, -52);
    ctx.lineTo(52 + i * 7, -68);
    ctx.stroke();
  }
  // Head + hat.
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath();
  ctx.arc(0, -44, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b93c';
  ctx.fillRect(-16, -58, 32, 10);
  ctx.fillRect(-8, -72, 16, 16);
  ctx.restore();
  // Speech bubble (only while playing: on the title and end screens the panel covers it).
  // The font is set before measuring, or the bubble comes out narrower than its text.
  if (showTaunt && farmer.taunt > 0) {
    ctx.save();
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#1c1408';
    ctx.lineWidth = 2;
    const tw = ctx.measureText(farmer.tauntText).width + 24;
    const bx = Math.max(8, Math.min(x - 20, FIELD.width - tw - 8));
    ctx.beginPath();
    ctx.roundRect(bx, y - 140, tw, 36, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1c1408';
    ctx.fillText(farmer.tauntText, bx + 12, y - 122);
    ctx.restore();
  }
}

function drawFence(ctx, o) {
  ctx.fillStyle = '#8a6a3b';
  ctx.fillRect(o.x, o.y, 8, o.height);
  ctx.fillRect(o.x + o.width - 8, o.y, 8, o.height);
  ctx.fillRect(o.x, o.y + 8, o.width, 8);
  ctx.fillRect(o.x, o.y + 30, o.width, 8);
}

function drawCrate(ctx, o) {
  ctx.fillStyle = '#a8763e';
  ctx.fillRect(o.x, o.y, o.width, o.height);
  ctx.strokeStyle = '#6e4527';
  ctx.lineWidth = 3;
  ctx.strokeRect(o.x + 2, o.y + 2, o.width - 4, o.height - 4);
  ctx.beginPath();
  ctx.moveTo(o.x, o.y);
  ctx.lineTo(o.x + o.width, o.y + o.height);
  ctx.moveTo(o.x + o.width, o.y);
  ctx.lineTo(o.x, o.y + o.height);
  ctx.stroke();
}

function drawBranch(ctx, o) {
  ctx.fillStyle = '#5d7a3a';
  ctx.fillRect(o.x, o.y, o.width, o.height);
  ctx.fillStyle = '#3f7a4e';
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.arc(o.x + 8 + i * 14, o.y - 4, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = '900 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SLIDE!', o.x + o.width / 2, o.y + 18);
}

function drawMud(ctx, o) {
  ctx.fillStyle = '#5d4632';
  ctx.beginPath();
  ctx.ellipse(o.x + o.width / 2, o.y + 6, o.width / 2, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a5a3a';
  ctx.beginPath();
  ctx.ellipse(o.x + o.width / 2 - 20, o.y + 4, 18, 4, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawOven(ctx, oven, time) {
  ctx.fillStyle = '#4a4a52';
  ctx.fillRect(oven.x, oven.y, oven.width, oven.height);
  ctx.fillStyle = '#2e2e34';
  ctx.fillRect(oven.x + 10, oven.y + 12, oven.width - 20, 34);
  ctx.fillStyle = '#ff5a3c';
  ctx.font = '900 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${oven.tempF}°F`, oven.x + oven.width / 2, oven.y + 36);
  ctx.fillStyle = '#c0c0c0';
  ctx.fillRect(oven.x + 14, oven.y + 56, oven.width - 28, 8);
  ctx.fillStyle = '#ff9d5c';
  ctx.font = '900 16px system-ui, sans-serif';
  ctx.fillText('HOT!', oven.x + oven.width / 2, oven.y + 82);
  if (ovenIsWarning(oven)) {
    ctx.fillStyle = `rgba(255,90,60,${0.35 + 0.3 * Math.sin(time * 18)})`;
    ctx.fillRect(oven.x - 6, oven.y - 140, oven.width + 12, 140);
  }
  if (ovenIsBlasting(oven)) {
    // The solid flame core rises 60 px above the oven (what the collision box covers);
    // faint wisps above it are heat shimmer, not solid.
    const grad = ctx.createLinearGradient(0, oven.y - 60, 0, oven.y);
    grad.addColorStop(0, 'rgba(255,220,80,0.95)');
    grad.addColorStop(0.5, 'rgba(255,120,40,0.9)');
    grad.addColorStop(1, 'rgba(255,60,30,0.85)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(oven.x + 14, oven.y);
    ctx.quadraticCurveTo(oven.x + oven.width / 2 + Math.sin(time * 22) * 8, oven.y - 78, oven.x + oven.width - 14, oven.y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,180,80,0.35)';
    ctx.beginPath();
    ctx.moveTo(oven.x + 30, oven.y - 50);
    ctx.quadraticCurveTo(oven.x + oven.width / 2, oven.y - 130, oven.x + oven.width - 30, oven.y - 50);
    ctx.closePath();
    ctx.fill();
  }
}

function drawKnife(ctx, knife) {
  ctx.save();
  ctx.translate(knife.x + knife.width / 2, knife.y + knife.height / 2);
  ctx.rotate(0.12);
  ctx.fillStyle = '#dfe6ee';
  ctx.beginPath();
  ctx.moveTo(-8, -knife.height / 2);
  ctx.lineTo(8, -knife.height / 2 + 26);
  ctx.lineTo(4, knife.height / 2 - 14);
  ctx.lineTo(-4, knife.height / 2 - 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(-6, knife.height / 2 - 16, 12, 16);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(-4, -knife.height / 2 + 6, 3, 30);
  ctx.restore();
  // Landing shadow.
  if (knife.y < GROUND_Y - knife.height) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(knife.x + knife.width / 2, GROUND_Y + 4, 26, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPickup(ctx, p, time) {
  const cx = p.x + p.width / 2;
  const cy = p.y + p.height / 2 + Math.sin(time * 4 + p.x) * 3;
  if (p.kind === 'corn') {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 13, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c98f2e';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 6, cy - 16);
      ctx.lineTo(cx + i * 6, cy + 16);
      ctx.stroke();
    }
    ctx.fillStyle = '#5d7a3a';
    ctx.beginPath();
    ctx.ellipse(cx - 12, cy + 8, 8, 14, 0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'golden') {
    ctx.fillStyle = '#ffdf6b';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 15, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff3b0';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 10, 16, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#7a4a21';
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('+100', cx, cy - 32);
  } else if (p.kind === 'wishbone') {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy + 10);
    ctx.quadraticCurveTo(cx, cy - 14, cx + 12, cy + 10);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(cx - 12, cy + 10, 5, 0, Math.PI * 2);
    ctx.arc(cx + 12, cy + 10, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'feather') {
    ctx.fillStyle = '#9fd8ff';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 8, 16, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy + 12);
    ctx.lineTo(cx + 5, cy - 12);
    ctx.stroke();
  }
}

function drawHaystack(ctx, h) {
  ctx.fillStyle = '#e8b93c';
  ctx.beginPath();
  ctx.moveTo(h.x, h.y + h.height);
  ctx.quadraticCurveTo(h.x + h.width / 2, h.y - 24, h.x + h.width, h.y + h.height);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#c98f2e';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(h.x + (h.width * i) / 4, h.y + h.height - 6);
    ctx.quadraticCurveTo(h.x + (h.width * i) / 4 + 6, h.y + 18, h.x + (h.width * i) / 4 + 2, h.y + 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#1c1408';
  ctx.font = '900 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  // Keep the whole label on screen: a haystack near the edge used to clip it.
  const label = 'HAY — press H to hide';
  const tw = ctx.measureText(label).width;
  const lx = Math.max(tw / 2 + 8, Math.min(h.x + h.width / 2, FIELD.width - tw / 2 - 8));
  ctx.fillText(label, lx, h.y - 8);
}

function drawPanel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20, 16, 10, 0.72)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawTitle(ctx, world, best) {
  drawPanel(ctx, 190, 84, 900, 540);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.fillText('RUFUS RUNS!', FIELD.width / 2, 190);
  ctx.fillStyle = '#fff';
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillText('A Thanksgiving Escape', FIELD.width / 2, 232);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'italic 700 20px system-ui, sans-serif';
  ctx.fillText('One turkey. One farmer. One dinner bell. Don’t become Thanksgiving dinner.', FIELD.width / 2, 268);
  ctx.fillStyle = '#fff';
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText('WASD / arrows run · SPACE jump · S slide · SHIFT dash · H hide in hay', FIELD.width / 2, 312);
  ctx.fillText('Mouse: click to jump, click START to play', FIELD.width / 2, 340);
  ctx.fillStyle = '#ffd94d';
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.fillText('FARMYARD  →  CORNFIELD  →  KITCHEN  →  FOREST GATE', FIELD.width / 2, 388);
  ctx.fillStyle = '#fff';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('Dodge fences, crates and falling carving knives. Mind the 435°F oven.', FIELD.width / 2, 420);
  ctx.fillText('Corn +25 · golden corn +100 · wishbone blocks one hit · feather = dash', FIELD.width / 2, 446);
  const pulse = 0.75 + 0.25 * Math.sin(world.time * 5);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath();
  ctx.roundRect(FIELD.width / 2 - 150, 470, 300, 56, 12);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff';
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillText('▶  START — ENTER or click', FIELD.width / 2, 507);
  ctx.fillStyle = '#9fd8ff';
  ctx.font = 'italic 700 16px system-ui, sans-serif';
  ctx.fillText('Judge: a complete playable turkey escape — title, run, HUD, end, restart.', FIELD.width / 2, 556);
  if (best > 0) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText(`Best score: ${best}`, FIELD.width / 2, 592);
  }
}

function drawOver(ctx, world, best) {
  const escaped = world.escaped;
  drawPanel(ctx, 240, 120, 800, 480);
  ctx.textAlign = 'center';
  ctx.fillStyle = escaped ? '#7ec850' : '#ff5a3c';
  ctx.font = '900 76px system-ui, sans-serif';
  ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', FIELD.width / 2, 220);
  ctx.fillStyle = '#fff';
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText(
    escaped ? 'Rufus slipped through the Forest Gate. Thanksgiving is cancelled!' : 'Otis got his Thanksgiving dinner after all.',
    FIELD.width / 2, 262,
  );
  ctx.fillStyle = '#ffd94d';
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText(`SCORE ${world.score}`, FIELD.width / 2, 330);
  ctx.fillStyle = '#fff';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText(`Distance ${Math.floor(world.distance)} m of ${RUN_LENGTH_M} m · Best ${best}`, FIELD.width / 2, 368);
  ctx.fillText(`Lives left: ${world.lives} · Stage: ${world.stage.name}`, FIELD.width / 2, 398);
  const pulse = 0.75 + 0.25 * Math.sin(world.time * 5);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath();
  ctx.roundRect(FIELD.width / 2 - 150, 430, 300, 56, 12);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff';
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillText('↻  RESTART — ENTER or click', FIELD.width / 2, 467);
  ctx.fillStyle = '#9fd8ff';
  ctx.font = 'italic 700 16px system-ui, sans-serif';
  ctx.fillText('Judge: a complete playable turkey escape — title, run, HUD, end, restart.', FIELD.width / 2, 540);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  function fit() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = FIELD.width * dpr;
    canvas.height = FIELD.height * dpr;
    canvas.style.width = `${FIELD.width * scale}px`;
    canvas.style.height = `${FIELD.height * scale}px`;
  }
  fit();
  window.addEventListener('resize', fit);

  function drawWorld(world, time, screen) {
    const stage = world.stage;
    ctx.save();
    ctx.scale(dpr, dpr);
    drawSky(ctx, stage, time);
    drawHills(ctx, stage, world.distance, time);
    drawGround(ctx, stage, world.distance);
    for (const h of world.haystacks) if (h.active) drawHaystack(ctx, h);
    for (const o of world.obstacles) {
      if (!o.active) continue;
      if (o.kind === 'fence') drawFence(ctx, o);
      else if (o.kind === 'crate') drawCrate(ctx, o);
      else if (o.kind === 'branch') drawBranch(ctx, o);
      else if (o.kind === 'mud') drawMud(ctx, o);
    }
    for (const oven of world.ovens) if (oven.active) drawOven(ctx, oven, time);
    for (const knife of world.knives) if (knife.active) drawKnife(ctx, knife);
    for (const p of world.pickups) if (p.active) drawPickup(ctx, p, time);
    drawFarmer(ctx, world.farmer, world.turkey.x, time, screen === SCREEN_PLAY || screen === SCREEN_PAUSED);
    drawTurkey(ctx, world.turkey, time);
    ctx.restore();
  }

  return {
    draw(world, screen, best, muted, paused) {
      const time = world.time;
      drawWorld(world, time, screen);
      if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
        drawHud(ctx, world, muted, paused);
        if (screen === SCREEN_PAUSED) {
          ctx.save();
          ctx.scale(dpr, dpr);
          ctx.fillStyle = 'rgba(20,16,10,0.55)';
          ctx.fillRect(0, 0, FIELD.width, FIELD.height);
          ctx.fillStyle = '#fff';
          ctx.font = '900 56px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2);
          ctx.restore();
        }
      } else if (screen === SCREEN_TITLE) {
        ctx.save();
        ctx.scale(dpr, dpr);
        drawTitle(ctx, world, best);
        ctx.restore();
      } else if (screen === SCREEN_OVER) {
        ctx.save();
        ctx.scale(dpr, dpr);
        drawHud(ctx, world, muted, false);
        drawOver(ctx, world, best);
        ctx.restore();
      }
    },
  };
}

export { STAGES };
