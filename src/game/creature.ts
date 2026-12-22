import type { Shape } from './data';

const TAU = Math.PI * 2;

export function hexA(hex: string, a: number) {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}

/** Draws a stylised cosmic creature in screen space. r = body radius in px. */
export function drawCreature(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  color2: string,
  shape: Shape,
  arms: number,
  t: number,
  alpha = 1,
  flash = 0,
) {
  if (r < 1) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  // outer glow
  ctx.globalCompositeOperation = 'lighter';
  let g = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 2.4);
  g.addColorStop(0, hexA(color, 0.35 + flash * 0.4));
  g.addColorStop(1, hexA(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.4, 0, TAU);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // back features
  if (shape === 'spikes' || shape === 'crown') {
    const n = Math.max(3, arms);
    ctx.fillStyle = color2;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, r * 0.04);
    for (let i = 0; i < n; i++) {
      const a = shape === 'crown' ? -Math.PI * 0.95 + (i / (n - 1)) * Math.PI * 0.9 : (i / n) * TAU + t * 0.4;
      const len = shape === 'crown' ? 1.7 + (i % 2) * 0.5 : 1.55 + 0.25 * Math.sin(t * 3 + i);
      const w = 0.12;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a - w) * r * 0.9, y + Math.sin(a - w) * r * 0.9);
      ctx.lineTo(x + Math.cos(a) * r * len, y + Math.sin(a) * r * len);
      ctx.lineTo(x + Math.cos(a + w) * r * 0.9, y + Math.sin(a + w) * r * 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  if (shape === 'tendrils') {
    const n = Math.max(3, arms);
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.5, r * 0.09);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + Math.sin(t * 0.8) * 0.2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7);
      const w = Math.sin(t * 2 + i) * r * 0.5;
      ctx.bezierCurveTo(
        x + Math.cos(a) * r * 1.3 - Math.sin(a) * w, y + Math.sin(a) * r * 1.3 + Math.cos(a) * w,
        x + Math.cos(a) * r * 1.8 + Math.sin(a) * w, y + Math.sin(a) * r * 1.8 - Math.cos(a) * w,
        x + Math.cos(a + 0.3 * Math.sin(t + i)) * r * 2.2, y + Math.sin(a + 0.3 * Math.sin(t + i)) * r * 2.2,
      );
      ctx.stroke();
    }
  }
  if (shape === 'spider') {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, r * 0.1);
    for (let i = 0; i < 8; i++) {
      const side = i < 4 ? -1 : 1;
      const k = i % 4;
      const base = -0.55 + k * 0.5;
      const sw = Math.sin(t * 2 + i * 1.3) * 0.15;
      const kx = x + side * r * (1.1 + 0.2 * k) , ky = y + (base - 0.7) * r * 0.9 + sw * r;
      const fx = x + side * r * (2 + 0.3 * k), fy = y + (base + 0.7) * r * 1.4;
      ctx.beginPath();
      ctx.moveTo(x + side * r * 0.5, y + base * r * 0.4);
      ctx.lineTo(kx, ky - r * 0.5);
      ctx.lineTo(fx, fy);
      ctx.stroke();
    }
  }
  if (shape === 'maw' || shape === 'shards') {
    const n = Math.max(3, arms);
    ctx.fillStyle = color2;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, r * 0.03);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU * (shape === 'shards' ? 1 : 1) + t * (shape === 'shards' ? 0.7 : -0.2);
      const rad = shape === 'shards' ? r * (1.5 + 0.3 * Math.sin(t * 2 + i * 2)) : r * 1.02;
      const sx = x + Math.cos(a) * rad;
      const sy = y + Math.sin(a) * rad;
      ctx.beginPath();
      if (shape === 'shards') {
        const s = r * 0.22;
        ctx.moveTo(sx, sy - s * 1.6);
        ctx.lineTo(sx + s, sy);
        ctx.lineTo(sx, sy + s * 1.6);
        ctx.lineTo(sx - s, sy);
      } else {
        ctx.moveTo(x + Math.cos(a - 0.1) * r * 0.95, y + Math.sin(a - 0.1) * r * 0.95);
        ctx.lineTo(x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r * 1.4);
        ctx.lineTo(x + Math.cos(a + 0.1) * r * 0.95, y + Math.sin(a + 0.1) * r * 0.95);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // body
  g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, flash > 0 ? '#ffffff' : color2);
  g.addColorStop(0.75, '#04020a');
  g.addColorStop(1, '#000');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, r * 0.05);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.stroke();

  // front features
  if (shape === 'ring' || shape === 'orb') {
    const n = shape === 'ring' ? Math.max(2, Math.min(arms, 4)) : 2;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      ctx.strokeStyle = hexA(color, 0.85);
      ctx.lineWidth = Math.max(1.5, r * 0.07);
      ctx.beginPath();
      ctx.ellipse(x, y, r * (1.5 + i * 0.35), r * (0.4 + 0.25 * i), (i / n) * Math.PI + Math.sin(t * 0.7 + i) * 0.4, 0, TAU);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  if (shape === 'eye') {
    ctx.fillStyle = hexA(color, 0.95);
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.8, r * 0.5, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#000';
    const px = Math.sin(t * 0.9) * r * 0.2;
    ctx.beginPath();
    ctx.ellipse(x + px, y, r * 0.14, r * 0.46, 0, 0, TAU);
    ctx.fill();
  } else if (shape === 'maw') {
    ctx.fillStyle = '#000';
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, r * 0.03);
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.2, r * 0.6, r * (0.15 + 0.1 * Math.abs(Math.sin(t * 2))), 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hexA(color, 1);
    [-0.3, 0.3].forEach((ex) => {
      ctx.beginPath();
      ctx.arc(x + ex * r, y - r * 0.3, r * 0.1, 0, TAU);
      ctx.fill();
    });
  } else {
    ctx.fillStyle = '#fff';
    ctx.shadowColor = color;
    ctx.shadowBlur = r * 0.2;
    [-0.28, 0.28].forEach((ex) => {
      ctx.beginPath();
      ctx.ellipse(x + ex * r, y - r * 0.12, r * 0.1, r * 0.06, ex > 0 ? -0.3 : 0.3, 0, TAU);
      ctx.fill();
    });
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}
