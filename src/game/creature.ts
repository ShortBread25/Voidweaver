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


/**
 * Name-driven boss silhouettes. These are deliberately separate from the
 * common enemy renderer: each named encounter gets a readable, animated
 * silhouette while retaining the same screen-space projection and hitbox.
 */
export function drawBossCreature(
  ctx: CanvasRenderingContext2D, x: number, y: number, r: number,
  color: string, color2: string, name: string, arms: number, t: number,
  alpha = 1, flash = 0, entrance = 1,
) {
  if (r < 1) return;
  const n = name.toLowerCase();
  const glow = (c = color, amount = 0.35) => {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y, r * 0.15, x, y, r * 2.9);
    g.addColorStop(0, hexA(c, amount)); g.addColorStop(1, hexA(c, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.9, 0, TAU); ctx.fill(); ctx.restore();
  };
  const poly = (pts: [number, number][], fill: string, stroke = color, width = Math.max(1, r * 0.045)) => {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke();
  };
  const orb = (px: number, py: number, rr: number, c: string, c2 = '#02030a') => {
    const g = ctx.createRadialGradient(px - rr * 0.35, py - rr * 0.35, rr * 0.08, px, py, rr);
    g.addColorStop(0, flash ? '#fff' : c); g.addColorStop(0.7, c2); g.addColorStop(1, '#000');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, rr, 0, TAU); ctx.fill();
    ctx.strokeStyle = c; ctx.lineWidth = Math.max(1, rr * 0.07); ctx.stroke();
  };
  const limb = (a: number, len: number, bend = 0.45, c = color, w = r * 0.11) => {
    const sx = x + Math.cos(a) * r * 0.55, sy = y + Math.sin(a) * r * 0.55;
    const mx = x + Math.cos(a + bend) * r * len * 0.62, my = y + Math.sin(a + bend) * r * len * 0.62;
    const ex = x + Math.cos(a) * r * len, ey = y + Math.sin(a) * r * len;
    ctx.strokeStyle = c; ctx.lineWidth = Math.max(1.5, w); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(mx, my, Math.max(1.5, w * 0.42), 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(ex, ey, Math.max(1.5, w * 0.25), 0, TAU); ctx.fill();
  };
  const ring = (rx: number, ry: number, rot: number, c = color, width = r * 0.09) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.strokeStyle = c; ctx.lineWidth = Math.max(1.5, width);
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.stroke(); ctx.restore();
  };
  const eyes = (count = 2, c = '#fff') => {
    ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = r * 0.35; ctx.fillStyle = c;
    for (let i = 0; i < count; i++) { const px = x + (i - (count - 1) / 2) * r * 0.34; ctx.beginPath(); ctx.ellipse(px, y - r * 0.16, r * 0.085, r * 0.13, 0, 0, TAU); ctx.fill(); }
    ctx.restore();
  };
  const spider = (mirror = false, icy = false, cosmic = false) => {
    const c = mirror ? '#f4f6ff' : icy ? '#c9f7ff' : color;
    const c2 = mirror ? '#d81e49' : icy ? '#5c9fff' : color2;
    for (let i = 0; i < 8; i++) {
      const side = i < 4 ? -1 : 1, k = i % 4;
      const base = -0.55 + k * 0.36;
      const bend = Math.sin(t * 2.1 + i * 1.7) * 0.12;
      const sx = x + side * r * 0.42, sy = y + base * r * 0.45;
      const kx = x + side * r * (1.05 + k * 0.16), ky = y + (base - 0.42 + bend) * r;
      const fx = x + side * r * (1.8 + k * 0.22), fy = y + (base + 0.82) * r * 1.35;
      ctx.strokeStyle = c; ctx.lineWidth = r * 0.105; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
      ctx.strokeStyle = c2; ctx.lineWidth = r * 0.035; ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
      if (cosmic) { ctx.fillStyle = '#070711'; ctx.beginPath(); ctx.arc(kx, ky, r * 0.11, 0, TAU); ctx.fill(); ctx.strokeStyle = '#9b6dff'; ctx.lineWidth = 1.5; ctx.stroke(); }
    }
    orb(x, y, r * 0.82, c, c2);
    ring(r * 1.08, r * 0.48, -0.25, c, r * 0.045);
    if (mirror) { poly([[x-r*.62,y-r*.55],[x,y-r*1.03],[x+r*.62,y-r*.55],[x+r*.3,y-r*.18],[x-r*.3,y-r*.18]], '#f4f6ff', '#d81e49', r*.05); }
    if (icy) { for(let i=0;i<6;i++){ const a=i*TAU/6+t*.2; poly([[x+Math.cos(a)*r*.8,y+Math.sin(a)*r*.8],[x+Math.cos(a)*r*1.35,y+Math.sin(a)*r*1.35],[x+Math.cos(a+.18)*r*.78,y+Math.sin(a+.18)*r*.78]], '#c9f7ff','#7deaff',r*.025); } }
    eyes(2, mirror ? '#ff355f' : icy ? '#dfffff' : '#fff');
  };
  const eye = (many = false) => {
    for (let i = 0; i < 3; i++) ring(r * (1.18 + i * 0.22), r * (0.33 + i * 0.09), t * (i % 2 ? -0.35 : 0.25) + i * 0.7, i === 1 ? '#fff' : color, r * 0.055);
    orb(x, y, r * 0.86, color2, '#000');
    ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, r * 0.66, r * 0.37, Math.sin(t) * 0.08, 0, TAU); ctx.fill();
    ctx.fillStyle = '#02030a'; ctx.beginPath(); ctx.ellipse(x + Math.sin(t * 0.8) * r * 0.18, y, r * 0.16, r * 0.34, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x-r*.1,y-r*.1,r*.09,0,TAU); ctx.fill();
    if (many) for(let i=0;i<6;i++){ const a=i*TAU/6; limb(a,r*1.75,.35,color,r*.045); }
  };
  const dragon = () => {
    // A long, articulated star-serpent with a horned jaw and luminous spine.
    const segs = 9;
    for (let i = segs - 1; i >= 0; i--) {
      const q = i / (segs - 1), px = x + Math.sin(t * 1.15 - i * 0.55) * r * (0.3 + q * 0.55);
      const py = y + (i - 3.5) * r * 0.42 + Math.cos(t - i * 0.45) * r * 0.12;
      const rr = r * (0.52 - q * 0.25);
      orb(px, py, rr, i % 2 ? color : '#b9ffff', color2);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px, py, Math.max(1.2, rr*.11), 0, TAU); ctx.fill();
      if (i < segs - 1) { ctx.strokeStyle = color; ctx.lineWidth = rr * .42; ctx.beginPath(); ctx.moveTo(px,py); ctx.lineTo(x+Math.sin(t*1.15-(i+1)*.55)*r*(.3+(i+1)/(segs-1)*.55), y+((i+1)-3.5)*r*.42); ctx.stroke(); }
    }
    const hx = x + Math.sin(t * 1.15 + .7) * r * .3, hy = y - r * 1.85;
    orb(hx, hy, r * .62, color, color2);
    poly([[hx-r*.48,hy+r*.12],[hx-r*.95,hy+r*.55],[hx-r*.2,hy+r*.42],[hx+r*.55,hy+r*.25],[hx+r*.92,hy+r*.62],[hx+r*.35,hy-r*.05]], color2, color, r*.05);
    for(let i=0;i<5;i++){ const px=hx-r*.4+i*r*.2; poly([[px,hy+r*.3],[px+r*.08,hy+r*.68],[px+r*.16,hy+r*.32]], '#eaffff', '#fff', 1); }
    for(let i=0;i<7;i++){ const px=x+Math.sin(t-i*.5)*r*.35, py=y-r*1.2+i*r*.38; ring(r*.38,r*.12,t+i,color,r*.035); }
  };
  const golem = () => {
    // Chunky plates, iron rivets, and a jaw built from angular rock.
    poly([[x-r*.9,y-r*.55],[x-r*.62,y-r*1.02],[x-r*.12,y-r*.9],[x+r*.12,y-r*1.05],[x+r*.72,y-r*.65],[x+r*.92,y+r*.38],[x+r*.42,y+r*.95],[x-r*.55,y+r*.85],[x-r*.98,y+r*.25]], color2, color, r*.09);
    poly([[x-r*.7,y-r*.5],[x-r*.28,y-r*.82],[x+r*.55,y-r*.58],[x+r*.72,y+r*.2],[x+r*.3,y+r*.65],[x-r*.45,y+r*.6],[x-r*.78,y+r*.12]], '#293344', '#c9d8eb', r*.05);
    for(let i=0;i<5;i++){ const px=x+(i-2)*r*.32; poly([[px-r*.13,y-r*.45],[px,y-r*.7],[px+r*.13,y-r*.45],[px,y-r*.12]], '#8292a8','#d7e3f2',r*.025); }
    for(const side of [-1,1]) { poly([[x+side*r*.7,y-r*.2],[x+side*r*1.35,y-r*.52],[x+side*r*1.58,y+r*.35],[x+side*r*.85,y+r*.5]], '#45546a','#b8c6e6',r*.06); for(let j=0;j<3;j++) limb(side*(.2+j*.42),1.6,.7,'#9ba9bb',r*.09); }
    poly([[x-r*.42,y+r*.2],[x,y+r*.08],[x+r*.42,y+r*.2],[x+r*.25,y+r*.5],[x-r*.25,y+r*.5]], '#05070d','#d6e2f3',r*.035);
    eyes(2,'#fff2bd');
  };
  const maw = (starEater = false) => {
    if(starEater) {
      ctx.save(); ctx.globalCompositeOperation='lighter';
      for(let i=0;i<28;i++){ const a=i*2.399+t*.12, rr=r*(1.65+(i%5)*.22); const px=x+Math.cos(a)*rr, py=y+Math.sin(a)*rr*.72; ctx.fillStyle=hexA(i%3?'#d9d5ff':'#fff',.8); ctx.beginPath(); ctx.arc(px,py,Math.max(1,r*.025),0,TAU); ctx.fill(); ctx.strokeStyle=hexA(color,.25); ctx.beginPath(); ctx.moveTo(px,py); ctx.lineTo(x+Math.cos(a)*r*.7,y+Math.sin(a)*r*.5); ctx.stroke(); }
      ctx.restore();
      ring(r*1.55,r*.72,t*.22,'#aaa6c9',r*.06);
    }
    orb(x,y,r,color2,'#000');
    ctx.fillStyle='#000'; ctx.beginPath(); ctx.ellipse(x,y+r*.18,r*.72,r*(.42+.16*Math.sin(t*2)),0,0,TAU); ctx.fill();
    ctx.strokeStyle=color; ctx.lineWidth=r*.075; ctx.stroke();
    for(let i=0;i<7;i++){ const q=(i-3)/3, px=x+q*r*.62; poly([[px,y+r*.08],[px+r*.08,y+r*.46],[px+r*.15,y+r*.1]], '#f7f4ff',color,r*.02); }
    for(let i=0;i<5;i++){ const q=(i-2)/2, px=x+q*r*.55; poly([[px,y+r*.52],[px+r*.08,y+r*.19],[px+r*.16,y+r*.52]], '#f7f4ff',color,r*.02); }
    if(starEater){ ctx.fillStyle='#000'; ctx.beginPath(); ctx.arc(x,y-r*.12,r*.23,0,TAU); ctx.fill(); ring(r*.5,r*.2,-.3,'#fff',r*.025); }
    else eyes(2);
  };
  const construct = () => {
    const spikes = Math.max(7, Math.min(18, arms));
    for(let i=0;i<spikes;i++){ const a=i*TAU/spikes+t*.12, len=r*(1.15+(i%3)*.2); poly([[x+Math.cos(a-.12)*r*.7,y+Math.sin(a-.12)*r*.7],[x+Math.cos(a)*len,y+Math.sin(a)*len],[x+Math.cos(a+.12)*r*.7,y+Math.sin(a+.12)*r*.7]],color2,color,r*.035); }
    orb(x,y,r*.82,color,color2); ring(r*1.35,r*.5,t*.5,'#fff',r*.035); eyes(3);
  };

  ctx.save(); ctx.globalAlpha = alpha; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  glow(color, 0.48 + flash * 0.35);
  if (n.includes('entity 001') || n.includes('singularity arachnid')) {
    spider(false,false,true);
    ctx.save(); ctx.globalCompositeOperation='lighter';
    for(let i=0;i<141;i++){ const a=i*2.399963+t*.16, rr=r*(1.08+(i%9)*.13), px=x+Math.cos(a)*rr, py=y+Math.sin(a)*rr*.72, sz=r*(.025+(i%4)*.009); ctx.fillStyle=i%2?'#9b6dff':'#25e6dc'; ctx.shadowColor=ctx.fillStyle; ctx.shadowBlur=sz*3; ctx.beginPath(); ctx.arc(px,py,sz,0,TAU); ctx.fill(); }
    ctx.restore(); ring(r*2.15,r*.82,-t*.18,'#25e6dc',r*.035);
  } else if (n.includes('pulsar leviathan') || n.includes('sunwyrm') || n.includes('thalassarch') || n.includes('beacon seraph')) {
    dragon();
  } else if (n.includes('rockjaw') || n.includes('dreadnought') || n.includes('goliath')) {
    golem();
  } else if (n.includes('lensing eye') || n.includes('parallax sovereign') || n.includes('ophelia nox') || n.includes('releaser')) {
    eye(true);
  } else if (n.includes('anti-spider') || n.includes('mirror-weaver')) {
    spider(true);
  } else if (n.includes('everfrost') || n.includes('permafrost') || n.includes('frostfang')) {
    spider(false,true);
  } else if (n.includes('star-eater') || n.includes('nihil') || n.includes('zhar-kul') || n.includes('protostar maw') || n.includes('constellation butcher')) {
    maw(n.includes('star-eater'));
  } else if (n.includes('thorn') || n.includes('briar') || n.includes('malgorath') || n.includes('unravelling')) {
    spider(false,false); for(let i=0;i<12;i++){const a=i*TAU/12+t*.1; limb(a,2.0,.8,'#a8ff70',r*.055); }
  } else if (n.includes('chrono') || n.includes('yesterday engine') || n.includes('helix omega')) {
    construct(); for(let i=0;i<4;i++){const a=i*Math.PI/2+t*.25; ring(r*(1.7+i*.22),r*.19,a,'#ffc46b',r*.035); }
    ctx.fillStyle='#fff1b5'; ctx.font='bold '+Math.max(8,r*.3)+'px monospace'; ctx.textAlign='center'; ctx.fillText('12',x,y+r*.12);
  } else if (n.includes('ember') || n.includes('sunwyrm') || n.includes('kraxis')) {
    construct(); for(let i=0;i<14;i++){const a=i*TAU/14; limb(a,1.7,.5,'#ff9a3c',r*.045);}
  } else if (n.includes('prism') || n.includes('crown of a thousand rays') || n.includes('pale regent')) {
    construct(); for(let i=0;i<7;i++){const a=i*TAU/7+t*.08; const px=x+Math.cos(a)*r*1.45, py=y+Math.sin(a)*r*1.1; poly([[px,py-r*.24],[px+r*.2,py],[px,py+r*.24],[px-r*.2,py]],i%2?'#8cfaff':'#ffdc78','#fff',r*.025);}
  } else if (n.includes('tidal') || n.includes('umbra vast') || n.includes('abyssal')) {
    orb(x,y,r,color2,'#000'); for(let i=0;i<6;i++) ring(r*(1.25+i*.18),r*(.38+i*.08),i*.7+t*.22,i%2?color:'#8ad8ff',r*.05);
    for(let i=0;i<8;i++) limb(i*TAU/8+t*.12,1.9,.65,color,r*.045);
  } else if (n.includes('sythe-ixion') || n.includes('strings')) {
    orb(x,y,r*.7,color2,'#000'); for(let i=0;i<12;i++){const a=i*TAU/12+t*.15; ctx.strokeStyle=color;ctx.lineWidth=r*.025;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*r*.5,y+Math.sin(a)*r*.5);ctx.lineTo(x+Math.cos(a)*r*2,y+Math.sin(a)*r*1.5);ctx.stroke();} ring(r*1.65,r*.55,t*.3,'#fff',r*.035);
  } else if (n.includes('sovereign') || n.includes('regent') || n.includes('crown')) {
    construct();
  } else {
    // Name-specific colour, title silhouette and animated appendages for all
    // remaining registered Chapter 1/2 bosses and Menu Tyrants.
    spider(false,false);
    for(let i=0;i<Math.min(arms,12);i++) limb(i*TAU/Math.min(arms,12)+t*.08,1.7,.55,color,r*.05);
    eyes(3);
  }
  // Individual silhouette accents: every registered encounter gets a second,
  // unmistakable anatomical read beyond its broad creature family.
  if (n.includes('protostar maw')) {
    for (let i=0;i<12;i++) { const a=i*TAU/12+t*.08; const px=x+Math.cos(a)*r*.72, py=y+Math.sin(a)*r*.52; poly([[px,py],[px+Math.cos(a)*r*.42,py+Math.sin(a)*r*.42],[px+Math.cos(a+.16)*r*.1,py+Math.sin(a+.16)*r*.1]],'#fff0fb',color,r*.025); }
    ring(r*1.48,r*.28,-.2,'#ffb7e9',r*.04);
  } else if (n.includes('rockjaw')) {
    for (const side of [-1,1]) { poly([[x+side*r*.45,y-r*.55],[x+side*r*1.15,y-r*1.35],[x+side*r*1.38,y-r*.25],[x+side*r*.7,y+r*.15]],'#8999b2','#e3edff',r*.06); }
    poly([[x-r*.5,y+r*.35],[x,y+r*.82],[x+r*.5,y+r*.35],[x,y+r*.18]],'#080b12','#dce8ff',r*.04);
  } else if (n.includes('prism warden')) {
    for(let i=0;i<7;i++){const a=-Math.PI*.85+i*Math.PI*.7/6, px=x+Math.cos(a)*r*1.25, py=y+Math.sin(a)*r*1.05; poly([[px,py-r*.42],[px+r*.22,py],[px,py+r*.42],[px-r*.22,py]],i%2?'#ffdc72':'#8ffaff','#fff',r*.025);}
    ring(r*1.8,r*.22,t*.3,'#fff1a8',r*.045);
  } else if (n.includes('ember regent') || n.includes('kraxis prime') || n.includes('catacomb sunwyrm')) {
    for(let i=0;i<9;i++){const a=-Math.PI*.95+i*Math.PI*1.9/8, px=x+Math.cos(a)*r*.85, py=y+Math.sin(a)*r*.7; poly([[px,py],[px+Math.cos(a)*r*(.8+.2*Math.sin(t*4+i)),py+Math.sin(a)*r*1.2],[px+Math.cos(a+.18)*r*.18,py+Math.sin(a+.18)*r*.18]],'#ff8b3d','#ffd27d',r*.035);}
    ring(r*1.65,r*.38,t*.22,'#ffb04a',r*.045);
  } else if (n.includes('lensing eye') || n.includes('parallax sovereign')) {
    for(let i=0;i<4;i++){const a=t*(i%2?-.22:.18)+i*Math.PI/4; ring(r*(1.45+i*.18),r*(.16+i*.035),a,i%2?'#d9ecff':'#75aaff',r*.035);}
    for(let i=0;i<5;i++){const a=i*TAU/5+t*.1; limb(a,r*1.35,.2,'#b9d9ff',r*.035);}
  } else if (n.includes('frostfang') || n.includes('permafrost')) {
    for(let i=0;i<9;i++){const q=i/8, px=x-r*(1.2+q*1.8), py=y+Math.sin(t*1.4+i*.5)*r*.38+q*r*.18; poly([[px,py-r*.2],[px-r*(.35+q*.18),py-r*.05],[px,py+r*.2]],'#c9f8ff','#74dfff',r*.025);}
    ring(r*1.25,r*.7,-.55,'#e8ffff',r*.035);
  } else if (n.includes('tidal neutron') || n.includes('thalassarch') || n.includes('umbra vast')) {
    for(const side of [-1,1]){ctx.save();ctx.translate(x,y);ctx.scale(side,1);ctx.fillStyle='#174c88';ctx.strokeStyle=color;ctx.lineWidth=r*.045;ctx.beginPath();ctx.moveTo(r*.35,-r*.25);ctx.quadraticCurveTo(r*1.65,-r*1.5,r*2.15,-r*.12);ctx.quadraticCurveTo(r*1.45,r*.15,r*1.2,r*.9);ctx.quadraticCurveTo(r*.75,r*.55,r*.35,r*.25);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
    ring(r*1.5,r*.23,t*.4,'#a8dfff',r*.04);
  } else if (n.includes('thorn empress') || n.includes('briar matriarch') || n.includes('malgorath')) {
    for(let i=0;i<6;i++){const a=i*TAU/6+t*.08, sx=x+Math.cos(a)*r*.55, sy=y+Math.sin(a)*r*.45; ctx.strokeStyle='#a8ff70';ctx.lineWidth=r*.07;ctx.beginPath();ctx.moveTo(sx,sy);ctx.bezierCurveTo(sx+Math.cos(a+.7)*r,sy+Math.sin(a+.7)*r,sx+Math.cos(a-.5)*r*1.7,sy+Math.sin(a-.5)*r*1.7,sx+Math.cos(a)*r*2.1,sy+Math.sin(a)*r*2.1);ctx.stroke(); for(let j=0;j<3;j++){const q=.4+j*.28, px=sx+Math.cos(a)*r*q*2, py=sy+Math.sin(a)*r*q*2; poly([[px,py],[px+Math.cos(a+1)*r*.22,py+Math.sin(a+1)*r*.22],[px+Math.cos(a-1)*r*.22,py+Math.sin(a-1)*r*.22]],'#caff91','#6bca48',r*.02);}}
  } else if (n.includes('chrono reaper') || n.includes('yesterday engine') || n.includes('helix omega')) {
    for(let i=0;i<3;i++){const a=t*(i%2?-.35:.28)+i*TAU/3; ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.strokeStyle=i===1?'#fff0a8':'#ffc46b';ctx.lineWidth=r*.075;ctx.beginPath();ctx.arc(0,0,r*(1.15+i*.28),-.7,.7);ctx.stroke();ctx.restore();}
    for(let i=0;i<4;i++){const a=i*Math.PI/2+t*.2; const px=x+Math.cos(a)*r*1.55,py=y+Math.sin(a)*r*1.05; poly([[px,py-r*.3],[px+r*.14,py],[px,py+r*.3],[px-r*.14,py]],'#fff0b5','#ffc46b',r*.025);}
  } else if (n.includes('anti-spider') || n.includes('mirror-weaver')) {
    for(let i=0;i<8;i++){const a=i*TAU/8-t*.08, px=x+Math.cos(a)*r*1.9,py=y+Math.sin(a)*r*1.25; poly([[x+Math.cos(a)*r*.7,y+Math.sin(a)*r*.5],[px,py],[x+Math.cos(a+.18)*r*.75,y+Math.sin(a+.18)*r*.55]],'#f5eaff','#ff4f86',r*.035);}
    ring(r*1.9,r*.78,-t*.16,'#ff4f86',r*.04);
  } else if (n.includes('star-eater') || n.includes('constellation butcher') || n.includes('nihil')) {
    for(let i=0;i<16;i++){const a=i*TAU/16+t*.06, rr=r*(1.35+(i%3)*.16), px=x+Math.cos(a)*rr,py=y+Math.sin(a)*rr*.72; poly([[px,py],[px+Math.cos(a)*r*.42,py+Math.sin(a)*r*.42],[px+Math.cos(a+.12)*r*.12,py+Math.sin(a+.12)*r*.12]],'#f8f4ff',color,r*.025);}
    ring(r*2.05,r*.5,t*.12,'#ffffff',r*.035);
  } else if (n.includes('zhar-kul')) {
    for(let i=0;i<10;i++){const a=i*TAU/10+t*.1, px=x+Math.cos(a)*r*.92,py=y+Math.sin(a)*r*.62; poly([[px,py],[px+Math.cos(a)*r*.78,py+Math.sin(a)*r*.78],[px+Math.cos(a+.2)*r*.16,py+Math.sin(a+.2)*r*.16]],'#ff5b43','#ffd0a6',r*.04);}
    poly([[x-r*.62,y+r*.08],[x-r*.25,y+r*.55],[x,y+r*.22],[x+r*.25,y+r*.55],[x+r*.62,y+r*.08],[x,y-r*.12]],'#08020a','#ff8b72',r*.045);
    ring(r*1.72,r*.44,t*.22,'#ff4d4d',r*.045);
  } else if (n.includes('ophelia nox')) {
    for(let i=0;i<5;i++){const a=i*TAU/5+t*.16; const px=x+Math.cos(a)*r*1.4,py=y+Math.sin(a)*r*.9; orb(px,py,r*.19,'#e7d7ff','#281342');}
    ring(r*1.7,r*.22,-.6,'#e3c9ff',r*.05);
  } else if (n.includes('sythe-ixion')) {
    for(let i=0;i<8;i++){const a=i*TAU/8+t*.2, px=x+Math.cos(a)*r*1.5,py=y+Math.sin(a)*r*.95; ctx.strokeStyle='#ff9be7';ctx.lineWidth=r*.025;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(px+Math.sin(t+i)*r*.4,py-r*.4,px,py);ctx.stroke(); orb(px,py,r*.09,'#fff0fa','#3a0030');}
    ring(r*1.7,r*.6,t*.25,'#ff8de3',r*.035);
  } else if (n.includes('pale regent')) {
    for(let i=0;i<9;i++){const a=-Math.PI*.95+i*Math.PI*1.9/8, px=x+Math.cos(a)*r*.95,py=y+Math.sin(a)*r*.8; poly([[px,py],[px+Math.cos(a)*r*.9,py+Math.sin(a)*r*1.1],[px+Math.cos(a+.14)*r*.15,py+Math.sin(a+.14)*r*.15]],'#e9e5d7','#fff8e7',r*.035);}
    poly([[x-r*.38,y-r*.1],[x,y+r*.42],[x+r*.38,y-r*.1],[x,y-r*.52]],'#f4efe2','#fff',r*.04);
  } else if (n.includes('crimson mirror') || n.includes('anti-spider')) {
    ring(r*1.65,r*.95,t*.4,'#ff789d',r*.04);
    for(let i=0;i<4;i++){const a=i*Math.PI/2+t*.12; limb(a,r*2.1,.8,'#ff9bb4',r*.04);}
  } else if (n.includes('releaser')) {
    for(let i=0;i<6;i++){const a=i*TAU/6+t*.12; const px=x+Math.cos(a)*r*1.55,py=y+Math.sin(a)*r*1.05; poly([[x+Math.cos(a)*r*.5,y+Math.sin(a)*r*.4],[px,py],[x+Math.cos(a+.12)*r*.58,y+Math.sin(a+.12)*r*.45]],'#e8f6ff','#80c9ff',r*.04);}
    ring(r*2.0,r*.28,t*.3,'#e8f6ff',r*.045);
  } else if (n.includes('everfrost')) {
    for(let i=0;i<8;i++){const a=i*TAU/8+t*.05; limb(a,r*(1.75+(i%2)*.25),.35,'#b9f5ff',r*.055); const px=x+Math.cos(a)*r*2,py=y+Math.sin(a)*r*1.35; poly([[px,py-r*.2],[px+r*.12,py],[px,py+r*.2],[px-r*.12,py]],'#e7ffff','#8deaff',r*.02);}
    ring(r*1.75,r*.48,-.35,'#b9f5ff',r*.04);
  } else if (n.includes('singularity arachnid') || n.includes('entity 001')) {
    for(let i=0;i<12;i++){const a=i*TAU/12+t*.035, rr=r*(1.55+(i%3)*.18), px=x+Math.cos(a)*rr,py=y+Math.sin(a)*rr*.75; ctx.strokeStyle=i%2?'#25e6dc':'#9b6dff';ctx.lineWidth=r*.035;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(px,py);ctx.stroke(); orb(px,py,r*.075,i%2?'#25e6dc':'#9b6dff','#05030a');}
    ring(r*2.3,r*.82,-t*.12,'#25e6dc',r*.035);
  } else if (n.includes('last horizon')) {
    for(let i=0;i<4;i++){const a=i*Math.PI/2+t*.1; const px=x+Math.cos(a)*r*1.4,py=y+Math.sin(a)*r*.9; poly([[px,py-r*.45],[px+r*.3,py],[px,py+r*.45],[px-r*.3,py]],'#d8c2ff','#fff',r*.035);}
    ring(r*2.1,r*.22,t*.18,'#d8c2ff',r*.05);
  }

  // Signature entrance flourish: a readable, name-matched attack tell that fades into combat.
  if (entrance < 1) {
    const k = Math.max(0, 1 - entrance), pulse = 0.35 + 0.65 * Math.sin((1-k) * Math.PI);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k * 0.9;
    ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.5, r * 0.055);
    if (n.includes('leviathan') || n.includes('wyrm') || n.includes('seraph') || n.includes('beacon')) {
      for (let i=-1;i<=1;i++) { ctx.beginPath(); ctx.moveTo(x+i*r*.18,y-r*.35); ctx.lineTo(x+i*r*.42,y-r*(2.2+entrance*.8)); ctx.stroke(); }
      ring(r*(1.2+entrance*1.5),r*.22,-.25+entrance*.5,'#b9ffff',r*.04);
    } else if (n.includes('goliath') || n.includes('rockjaw') || n.includes('regent') || n.includes('colossus')) {
      ring(r*(1.1+entrance*2.1),r*(.34+entrance*.2),0,color,r*.08);
      for(let i=0;i<6;i++){const a=i*TAU/6; ctx.beginPath();ctx.moveTo(x+Math.cos(a)*r*.8,y+Math.sin(a)*r*.8);ctx.lineTo(x+Math.cos(a)*r*(1.4+entrance*1.6),y+Math.sin(a)*r*(1.4+entrance*1.6));ctx.stroke();}
    } else if (n.includes('eye') || n.includes('releaser') || n.includes('parallax') || n.includes('ophelia')) {
      ring(r*(1.35+entrance*1.6),r*(.45+entrance*.3),t*.8,color,r*.07);
      ring(r*(.8+entrance*1.1),r*(.22+entrance*.15),-t*.9,'#ffffff',r*.035);
    } else if (n.includes('chrono') || n.includes('yesterday') || n.includes('helix')) {
      for(let i=0;i<4;i++) ring(r*(1.25+entrance*(.5+i*.25)),r*.16,t*(i%2?-.8:.8)+i*.7,i%2?'#fff':color,r*.04);
    } else if (n.includes('thorn') || n.includes('briar') || n.includes('matriarch') || n.includes('malgorath')) {
      for(let i=0;i<8;i++){const a=i*TAU/8+t*.15; ctx.beginPath();ctx.moveTo(x+Math.cos(a)*r*.7,y+Math.sin(a)*r*.7);ctx.quadraticCurveTo(x+Math.cos(a+1)*r*1.6,y+Math.sin(a+1)*r*1.6,x+Math.cos(a)*r*(1.5+entrance),y+Math.sin(a)*r*(1.5+entrance));ctx.stroke();}
    } else if (n.includes('prism') || n.includes('ray') || n.includes('crown')) {
      for(let i=0;i<7;i++){const a=i*TAU/7+t*.1; ctx.beginPath();ctx.moveTo(x+Math.cos(a)*r*.8,y+Math.sin(a)*r*.8);ctx.lineTo(x+Math.cos(a)*r*(1.5+entrance*2),y+Math.sin(a)*r*(1.5+entrance*2));ctx.stroke();}
    } else {
      // Rift-opening entrance for mirror, tide, hunger and origin entities.
      ring(r*(1.2+entrance*2),r*(.55+entrance*.35),t*.45,color,r*.08);
      ctx.beginPath();ctx.moveTo(x-r*(1.5+entrance),y-r*.2);ctx.lineTo(x,y-r*(2+entrance));ctx.lineTo(x+r*(1.5+entrance),y-r*.2);ctx.stroke();
    }
    // A readable full-body arrival: a burst of radial energy, orbiting shards,
    // and two expanding dimensional rings around the creature.
    ctx.strokeStyle = hexA(color, k * 0.72);
    ctx.lineWidth = Math.max(1.5, r * 0.035);
    for (let i = 0; i < 18; i++) {
      const a = i * TAU / 18 + t * 0.08;
      const inner = r * (1.25 + (i % 3) * 0.12);
      const outer = r * (2.1 + k * 1.45 + Math.sin(t * 2 + i) * 0.12);
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * inner, y + Math.sin(a) * inner);
      ctx.lineTo(x + Math.cos(a) * outer, y + Math.sin(a) * outer);
      ctx.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12 - t * 0.7;
      const rr = r * (1.75 + k * 0.9);
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.62;
      ctx.fillStyle = hexA(i % 2 ? '#ffffff' : color, k * 0.95);
      ctx.shadowColor = color; ctx.shadowBlur = r * 0.18;
      ctx.beginPath(); ctx.arc(px, py, Math.max(1.5, r * (0.025 + k * 0.018)), 0, TAU); ctx.fill();
    }
    ring(r * (1.55 + k * 1.7), r * (0.38 + k * 0.24), t * 0.32, '#ffffff', r * 0.035);
    ring(r * (1.9 + k * 1.1), r * (0.52 + k * 0.3), -t * 0.24, color, r * 0.045);
    ctx.fillStyle = hexA(color, k * pulse * 0.35); ctx.beginPath(); ctx.arc(x,y,r*(1.2+entrance*1.5),0,TAU); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
