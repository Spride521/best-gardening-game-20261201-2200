// Sunnypatch Garden — canvas renderer.
// The garden is one canvas: sky, lawn, beds, pond and every plant. The
// DOM around it holds the shop, the calendar and the tool belt; this file
// only paints the garden itself.

import { COLS, ROWS } from './config.js';
import { isMature, stageOf } from './garden.js';
import { drawPest, drawPlant, drawWeed } from './plants.js';

export const CANVAS_W = 960;
export const CANVAS_H = 620;

const PLOT_X0 = 24;
const PLOT_Y0 = 88;
const PLOT_W = 164;
const PLOT_H = 112;
const GAP_X = 10;
const GAP_Y = 10;
const POND = { x: 922, y: 170, r: 40 };

// Soil colour by moisture: dry pale dust down to dark wet loam.
const SOIL = ['#b08a5e', '#9a744a', '#7d5c38', '#5f452a'];

export function plotRect(index) {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  return {
    x: PLOT_X0 + col * (PLOT_W + GAP_X),
    y: PLOT_Y0 + row * (PLOT_H + GAP_Y),
    w: PLOT_W,
    h: PLOT_H,
  };
}

export function pointToPlot(x, y) {
  for (let i = 0; i < COLS * ROWS; i++) {
    const r = plotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

export function pointInPond(x, y) {
  const dx = x - POND.x;
  const dy = y - POND.y;
  return dx * dx + dy * dy <= POND.r * POND.r;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, state, t) {
  const g = ctx.createLinearGradient(0, 0, 0, 90);
  g.addColorStop(0, '#bfe6f5');
  g.addColorStop(1, '#e8f6df');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, 90);

  // Sun rides a low arc across the morning sky.
  const sunX = 90 + ((state.day - 1) % 3) * 30 + Math.sin(t * 0.05) * 12;
  const sunY = 44 - Math.sin(t * 0.05) * 4;
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,74,0.55)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.1;
    ctx.beginPath();
    ctx.moveTo(sunX + Math.cos(a) * 32, sunY + Math.sin(a) * 32);
    ctx.lineTo(sunX + Math.cos(a) * 42, sunY + Math.sin(a) * 42);
    ctx.stroke();
  }

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 3; i++) {
    const cx = ((t * 6 + i * 330) % 1100) - 80;
    const cy = 26 + i * 18;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 34, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 22, cy + 4, 24, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLawn(ctx, t) {
  const g = ctx.createLinearGradient(0, 88, 0, CANVAS_H);
  g.addColorStop(0, '#8fce6e');
  g.addColorStop(1, '#6db356');
  ctx.fillStyle = g;
  ctx.fillRect(0, 88, CANVAS_W, CANVAS_H - 88);

  // Grass tufts and border flowers.
  ctx.strokeStyle = 'rgba(46,125,58,0.7)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const x = (i * 37 + 13) % CANVAS_W;
    const y = 596 + ((i * 53) % 18);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 3, y - 7);
    ctx.moveTo(x, y);
    ctx.lineTo(x + 3, y - 8);
    ctx.stroke();
  }
  const petals = ['#ff8fb0', '#ffd94a', '#c9a7ff', '#ffffff'];
  for (let i = 0; i < 10; i++) {
    const x = 30 + i * 96 + Math.sin(t + i) * 2;
    const y = 582;
    ctx.fillStyle = petals[i % petals.length];
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ff9d2e';
    ctx.beginPath();
    ctx.arc(x, y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Two butterflies drifting over the beds.
  for (let i = 0; i < 2; i++) {
    const bx = 200 + i * 420 + Math.sin(t * 0.7 + i * 2.4) * 60;
    const by = 130 + Math.cos(t * 0.9 + i) * 18;
    const flap = Math.sin(t * 10 + i * 3) * 0.5;
    ctx.fillStyle = i === 0 ? '#ff9ecf' : '#ffd94a';
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(flap * 0.3);
    ctx.beginPath();
    ctx.ellipse(-5, 0, 6, 4, -0.5 - flap * 0.4, 0, Math.PI * 2);
    ctx.ellipse(5, 0, 6, 4, 0.5 + flap * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPond(ctx, t) {
  ctx.fillStyle = '#7cc7e8';
  ctx.beginPath();
  ctx.arc(POND.x, POND.y, POND.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a5dcf2';
  ctx.beginPath();
  ctx.ellipse(POND.x - 8, POND.y - 8, 22, 12, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const rr = 10 + ((t * 14 + i * 12) % 30);
    ctx.globalAlpha = 1 - (rr - 10) / 30;
    ctx.beginPath();
    ctx.arc(POND.x, POND.y, rr, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Wooden rim and a little sign.
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(POND.x, POND.y, POND.r + 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff8e6';
  roundRect(ctx, POND.x - 30, POND.y + POND.r + 8, 60, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#5a4632';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('POND', POND.x, POND.y + POND.r + 19);
}

function drawPlot(ctx, state, index, t) {
  const plot = state.plots[index];
  const r = plotRect(index);
  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 16;

  // Mature beds glow so the eye finds the harvest.
  if (isMature(plot)) {
    ctx.save();
    ctx.shadowColor = 'rgba(255,215,74,0.9)';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#ffe9a8';
    roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 12);
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = SOIL[plot.moisture];
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();

  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.14)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i++) {
    const y = r.y + (r.h / 4) * i;
    ctx.beginPath();
    ctx.moveTo(r.x + 10, y);
    ctx.lineTo(r.x + r.w - 10, y);
    ctx.stroke();
  }

  // Dry soil cracks when a crop is thirsty.
  if (plot.crop !== null && plot.moisture === 0) {
    ctx.strokeStyle = 'rgba(60,35,15,0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(r.x + 30, r.y + 20);
    ctx.lineTo(r.x + 44, r.y + 34);
    ctx.lineTo(r.x + 38, r.y + 48);
    ctx.moveTo(r.x + 110, r.y + 26);
    ctx.lineTo(r.x + 98, r.y + 42);
    ctx.lineTo(r.x + 112, r.y + 56);
    ctx.stroke();
  }

  if (plot.crop !== null) {
    drawPlant(ctx, plot.crop, stageOf(plot), cx, baseY, 120, t);
    // A slim growth bar along the bed's foot.
    if (!isMature(plot)) {
      const bw = 64;
      const bx = cx - bw / 2;
      const by = r.y + r.h - 10;
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      roundRect(ctx, bx, by, bw, 7, 3.5);
      ctx.fill();
      if (plot.growth > 0) {
        ctx.fillStyle = '#8be06a';
        roundRect(ctx, bx + 1, by + 1, Math.max(4, (bw - 2) * (plot.growth / 100)), 5, 2.5);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = '#7a4d16';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('RIPE!', cx, r.y + 16);
    }
  }
  if (plot.weed) drawWeed(ctx, cx + 42, baseY, 90, t);
  if (plot.pest) drawPest(ctx, cx - 30, baseY, 90, t);

  // Hover ring.
  if (state.hoverPlot === index) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 10);
    ctx.stroke();
  }
}

function drawFx(ctx, state, now) {
  state.fx = state.fx.filter((f) => now - f.at < 900);
  for (const f of state.fx) {
    const age = (now - f.at) / 900;
    const r = plotRect(f.plot);
    const cx = r.x + r.w / 2;
    if (f.kind === 'drops') {
      ctx.fillStyle = `rgba(80,170,255,${1 - age})`;
      for (let i = 0; i < 5; i++) {
        const dx = (i - 2) * 18;
        const dy = age * 46;
        ctx.beginPath();
        ctx.arc(cx + dx, r.y + 14 + dy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (f.kind === 'sprout') {
      ctx.fillStyle = `rgba(120,220,120,${1 - age})`;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * age * 30, r.y + r.h / 2 + Math.sin(a) * age * 24, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (f.kind === 'coins') {
      ctx.fillStyle = `rgba(122,77,22,${1 - age})`;
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(f.text || '', cx, r.y + 30 - age * 30);
    } else if (f.kind === 'puff') {
      ctx.fillStyle = `rgba(150,150,150,${0.7 * (1 - age)})`;
      ctx.beginPath();
      ctx.arc(cx, r.y + r.h / 2, 10 + age * 22, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// The tool the player is holding, drawn at the cursor.
function drawToolCursor(ctx, state) {
  if (state.phase !== 'play') return;
  const { mouseX: x, mouseY: y, tool } = state;
  if (x === 0 && y === 0) return;
  ctx.save();
  ctx.translate(x, y);
  if (tool === 'can') {
    ctx.rotate(-0.4);
    ctx.fillStyle = '#4a90d9';
    roundRect(ctx, -14, -8, 26, 18, 5);
    ctx.fill();
    ctx.strokeStyle = '#2f6db3';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(12, -2);
    ctx.lineTo(26, -12);
    ctx.stroke();
    ctx.fillStyle = '#7cc7e8';
    ctx.beginPath();
    ctx.arc(28, -13, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.arc(-6, -14, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool === 'harvest') {
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 9, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e07856';
    ctx.beginPath();
    ctx.arc(10, -6, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool === 'shovel') {
    ctx.strokeStyle = '#8a6a42';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-12, 12);
    ctx.lineTo(8, -8);
    ctx.stroke();
    ctx.fillStyle = '#b9c4cc';
    ctx.beginPath();
    ctx.moveTo(8, -8);
    ctx.lineTo(20, -4);
    ctx.lineTo(14, 6);
    ctx.closePath();
    ctx.fill();
  } else {
    // A seed packet for the selected crop.
    ctx.fillStyle = '#fff8e6';
    ctx.strokeStyle = '#c9a25e';
    ctx.lineWidth = 2;
    roundRect(ctx, -11, -13, 22, 26, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4d8a4f';
    ctx.beginPath();
    ctx.arc(0, -2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2e22';
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SEED', 0, 9);
  }
  ctx.restore();
}

export function renderGame(ctx, state, t) {
  const now = Date.now();
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawSky(ctx, state, t);
  drawLawn(ctx, t);
  for (let i = 0; i < COLS * ROWS; i++) drawPlot(ctx, state, i, t);
  drawPond(ctx, t);
  drawFx(ctx, state, now);
  drawToolCursor(ctx, state);
}
