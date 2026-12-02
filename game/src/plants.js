// Sunnypatch Garden — plant art.
// Every crop is drawn from code, stage by stage, so each one stays
// recognisable from a sprout to a ripe harvest. No image files.

import { CROPS } from './config.js';

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function stem(ctx, x, y0, y1, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y0);
  ctx.quadraticCurveTo(x + 4, (y0 + y1) / 2, x, y1);
  ctx.stroke();
}

function berry(ctx, x, y, r, crop) {
  ctx.fillStyle = crop.berry;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = crop.berryDark;
  ctx.beginPath();
  ctx.arc(x + r * 0.35, y + r * 0.4, r * 0.18, 0, Math.PI * 2);
  ctx.fill();
}

// Draw one crop at (cx, baseY) — baseY is the soil line. `size` is the
// bed's inner width; `t` is seconds, for a gentle sway. Stage 0 is a
// fresh seed mound, 4 is ripe and ready to pick.
export function drawPlant(ctx, cropId, stage, cx, baseY, size, t) {
  const crop = CROPS[cropId];
  if (!crop) return;
  const sway = Math.sin(t * 1.4 + cx * 0.05) * 2;
  const s = size / 100;

  if (stage === 0) {
    ctx.fillStyle = '#6b4a2f';
    for (const [dx, dy, r] of [[-8, -2, 4], [2, -4, 5], [10, -1, 3.5]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, baseY + dy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#8a6a42';
    ctx.beginPath();
    ctx.arc(cx + 2 * s, baseY - 6 * s, 2 * s, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (stage === 1) {
    stem(ctx, cx, baseY, baseY - 16 * s, crop.vine, 2.5 * s);
    leaf(ctx, cx - 2 * s, baseY - 12 * s, 13 * s, -0.7, crop.leaf);
    leaf(ctx, cx + 2 * s, baseY - 12 * s, 13 * s, 0.7, crop.leaf);
    return;
  }

  if (stage === 2) {
    stem(ctx, cx, baseY, baseY - 26 * s, crop.vine, 3 * s);
    leaf(ctx, cx - 4 * s, baseY - 18 * s, 17 * s, -0.8, crop.leaf);
    leaf(ctx, cx + 4 * s, baseY - 18 * s, 17 * s, 0.8, crop.leaf);
    leaf(ctx, cx, baseY - 26 * s, 15 * s, 0, crop.leaf);
    return;
  }

  // Stages 3 and 4 share the grown plant; stage 4 adds the ripe fruit.
  const top = baseY - 34 * s;
  stem(ctx, cx, baseY, top, crop.vine, 3.5 * s);
  leaf(ctx, cx - 8 * s, baseY - 20 * s, 20 * s, -0.9, crop.leaf);
  leaf(ctx, cx + 8 * s, baseY - 20 * s, 20 * s, 0.9, crop.leaf);
  leaf(ctx, cx - 4 * s, baseY - 30 * s, 17 * s, -0.4, crop.leaf);
  leaf(ctx, cx + 5 * s, baseY - 30 * s, 17 * s, 0.4, crop.leaf);

  if (stage === 3) {
    // Buds: the fruit is coming.
    ctx.fillStyle = crop.berry;
    for (const [dx, dy] of [[-10, -26], [10, -24], [0, -32]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s + sway * 0.4, baseY + dy * s, 3.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  // Stage 4: ripe fruit, drawn per crop so each harvest looks different.
  ctx.save();
  ctx.translate(sway, 0);
  if (cropId === 'sunberry') {
    for (const [dx, dy, r] of [[-13, -22, 7], [11, -26, 7.5], [0, -16, 8], [-2, -30, 6]]) {
      berry(ctx, cx + dx * s, baseY + dy * s, r * s, crop);
    }
  } else if (cropId === 'starcarrot') {
    // Orange shoulders poking out of the soil, leafy tops above.
    ctx.fillStyle = crop.berry;
    for (const [dx, w] of [[-12, 11], [1, 12], [13, 10]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * s, baseY - 4 * s, w * s * 0.55, 9 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.berryDark;
      ctx.fillRect(cx + (dx - w * 0.4) * s, baseY - 8 * s, w * s * 0.8, 1.6 * s);
      ctx.fillStyle = crop.berry;
    }
  } else if (cropId === 'moonmelon') {
    ctx.fillStyle = crop.berry;
    ctx.beginPath();
    ctx.arc(cx, baseY - 20 * s, 16 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.berryDark;
    ctx.lineWidth = 2 * s;
    for (const a of [-0.6, 0, 0.6]) {
      ctx.beginPath();
      ctx.arc(cx, baseY - 20 * s, 11 * s, a - 0.5, a + 0.5);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.arc(cx - 6 * s, baseY - 26 * s, 3.5 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (cropId === 'cloudpumpkin') {
    ctx.fillStyle = crop.berry;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 16 * s, 19 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.berryDark;
    ctx.lineWidth = 1.8 * s;
    for (const dx of [-9, 0, 9]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * s * 0.5, baseY - 16 * s, 6 * s, 13 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    stem(ctx, cx + 2 * s, baseY - 28 * s, baseY - 36 * s, crop.vine, 3 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(cx - 8 * s, baseY - 22 * s, 4 * s, 2.5 * s, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// A weed: spiky dark tuft with a small purple flower.
export function drawWeed(ctx, cx, baseY, size, t) {
  const s = size / 100;
  const sway = Math.sin(t * 2 + cx) * 1.5;
  ctx.save();
  ctx.translate(sway, 0);
  ctx.strokeStyle = '#2c5a26';
  ctx.lineWidth = 2.5 * s;
  ctx.lineCap = 'round';
  for (const [dx, h, lean] of [[-10, 26, -0.5], [-3, 32, -0.15], [4, 30, 0.15], [11, 24, 0.5]]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * s, baseY);
    ctx.quadraticCurveTo(cx + (dx + lean * 20) * s, baseY - h * s * 0.6, cx + (dx + lean * 30) * s, baseY - h * s);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a5fc0';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 4 * s, baseY - 34 * s + Math.sin(a) * 4 * s, 3 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath();
  ctx.arc(cx, baseY - 34 * s, 2.5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Aphids: dark dots with waving legs, plus a warning bubble.
export function drawPest(ctx, cx, baseY, size, t) {
  const s = size / 100;
  const wiggle = Math.sin(t * 6 + cx) * 2;
  for (const [dx, dy] of [[-10, -14], [6, -20], [14, -10]]) {
    ctx.fillStyle = '#3a2a1a';
    ctx.beginPath();
    ctx.arc(cx + dx * s + wiggle * 0.4, baseY + dy * s, 3.2 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3a2a1a';
    ctx.lineWidth = 1.2 * s;
    for (const la of [-0.9, 0, 0.9]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * s, baseY + dy * s);
      ctx.lineTo(cx + (dx + Math.sin(la) * 6) * s, baseY + (dy + Math.cos(la) * 5) * s);
      ctx.stroke();
    }
  }
  // Warning bubble.
  ctx.fillStyle = '#fff3c4';
  ctx.strokeStyle = '#d9a400';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx + 20 * s, baseY - 34 * s, 9 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#b3261e';
  ctx.font = `bold ${13 * s}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', cx + 20 * s, baseY - 33 * s);
}
