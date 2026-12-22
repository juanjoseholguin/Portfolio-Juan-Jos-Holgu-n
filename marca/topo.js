// Líneas topográficas animadas (curvas de nivel) que reaccionan al puntero.
// Marching squares sobre un campo de ruido suave. Se pausa fuera de pantalla.

import { lite } from './stage.js';

const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const smooth = (t) => t * t * (3 - 2 * t);
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  const u = smooth(xf), v = smooth(yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function createTopo(canvas, { colors = ['#ffffff'], levels = 9, step = 16, alpha = 0.5, speed = 1, lineWidth = 1.4 } = {}) {
  const small = matchMedia('(max-width: 860px)').matches;
  if (small) { step = Math.round(step * 1.5); levels = Math.max(6, levels - 3); }
  const gap = small ? 60 : lite ? 95 : 40;
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0, h = 0, cols = 0, rows = 0, field, dpr = 1, raf = 0, visible = false, last = 0;
  const ptr = { x: -9999, y: -9999, k: 0 };

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(1.5, devicePixelRatio || 1);
    w = Math.max(1, r.width); h = Math.max(1, r.height);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    cols = Math.ceil(w / step) + 1; rows = Math.ceil(h / step) + 1;
    field = new Float32Array(cols * rows);
  };

  const draw = (t) => {
    const z = t * 0.00006 * speed;
    const sc = 0.0042;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const x = i * step, y = j * step;
        let v = noise(x * sc + z, y * sc - z * 0.6) * 0.62 + noise(x * sc * 2.1 - z, y * sc * 2.1 + 3.3) * 0.28 + noise(x * sc * 4.3 + 7, y * sc * 4.3 + z) * 0.1;
        if (ptr.k > 0.01) { const dx = x - ptr.x, dy = y - ptr.y; v += ptr.k * 0.35 * Math.exp(-(dx * dx + dy * dy) / 26000); }
        field[j * cols + i] = v;
      }
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = lineWidth; ctx.lineCap = 'round';
    for (let l = 0; l < levels; l++) {
      const iso = 0.22 + (l / levels) * 0.62;
      ctx.strokeStyle = colors[l % colors.length];
      ctx.globalAlpha = alpha * (0.45 + 0.55 * (l / levels));
      ctx.beginPath();
      for (let j = 0; j < rows - 1; j++) {
        for (let i = 0; i < cols - 1; i++) {
          const a = field[j * cols + i], b = field[j * cols + i + 1], c = field[(j + 1) * cols + i + 1], d = field[(j + 1) * cols + i];
          const idx = (a > iso ? 8 : 0) | (b > iso ? 4 : 0) | (c > iso ? 2 : 0) | (d > iso ? 1 : 0);
          if (idx === 0 || idx === 15) continue;
          const x = i * step, y = j * step;
          const top = [x + step * ((iso - a) / (b - a)), y];
          const right = [x + step, y + step * ((iso - b) / (c - b))];
          const bottom = [x + step * ((iso - d) / (c - d)), y + step];
          const left = [x, y + step * ((iso - a) / (d - a))];
          const seg = (p, q) => { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); };
          switch (idx) {
            case 1: case 14: seg(left, bottom); break;
            case 2: case 13: seg(bottom, right); break;
            case 3: case 12: seg(left, right); break;
            case 4: case 11: seg(top, right); break;
            case 6: case 9: seg(top, bottom); break;
            case 7: case 8: seg(left, top); break;
            case 5: seg(left, top); seg(bottom, right); break;
            case 10: seg(top, right); seg(left, bottom); break;
          }
        }
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };

  const loop = (t) => {
    raf = 0;
    if (!visible) return;
    if (!document.hidden && t - last > gap) { last = t; ptr.k *= 0.96; draw(t); }
    raf = requestAnimationFrame(loop);
  };
  const start = () => { if (!raf && !reduce) raf = requestAnimationFrame(loop); };

  resize();
  draw(performance.now());
  addEventListener('resize', () => { resize(); draw(performance.now()); });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); }).observe(canvas);
  const host = canvas.parentElement;
  host.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; ptr.k = Math.min(1, ptr.k + 0.12);
  }, { passive: true });
}
