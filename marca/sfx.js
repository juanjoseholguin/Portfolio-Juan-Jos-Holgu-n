// Efectos de sonido hechos con código, sin archivos. Solo suenan cuando alguien toca algo; el botón de la barra los apaga todos.
const TAU = Math.PI * 2, noise = () => Math.random() * 2 - 1;
const make = (sr, s, fn) => { const a = new Float32Array(Math.round(sr * s)); for (let i = 0; i < a.length; i++) a[i] = fn(i / sr, i); return a; };
// Resonador de dos polos: lo que le da cuerpo de madera o de metal a un golpe
const ring = (sr, f, q) => { const r = Math.exp(-Math.PI * f / q / sr), b = 2 * r * Math.cos(TAU * f / sr), g = 1 - r; let y1 = 0, y2 = 0; return (x) => { const y = x * g + b * y1 - r * r * y2; y2 = y1; y1 = y; return y; }; };
const low = (sr, f) => { const k = 1 - Math.exp(-TAU * f / sr); let y = 0; return (x) => (y += (x - y) * k); };
// Todos salen al mismo volumen máximo, con un final suave para que no chasqueen
const level = (a, peak) => { let m = 1e-6, dc = 0; for (const v of a) dc += v; dc /= a.length; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] -= dc)); const n = Math.min(400, a.length >> 2); for (let i = 0; i < a.length; i++) a[i] *= (peak / m) * Math.min(1, (a.length - 1 - i) / n) * Math.min(1, (i + 1) / 24); return a; };

export const SOUNDS = {
  // Nudillos en una puerta maciza
  knock(sr) { const R = [[172, 9, 1], [298, 11, 0.6], [515, 12, 0.32], [930, 9, 0.12]].map(([f, q, g]) => [ring(sr, f, q), g]), soft = low(sr, 2600); return level(make(sr, 0.28, (t) => { const x = soft(noise()) * Math.exp(-t * 420) * 30; return R.reduce((s, [r, g]) => s + r(x) * g * 6, 0) + x * 0.03; }), 0.8); },
  // Bisagra vieja: la madera se pega y se suelta muchas veces, cada vez a otro ritmo
  creak(sr) {
    const R = [[390, 14, 1], [760, 18, 0.7], [1240, 20, 0.45], [2150, 16, 0.16]].map(([f, q, g]) => [ring(sr, f, q), g]), D = 1.15; let ph = 0, amp = 1;
    return level(make(sr, D, (t) => { const k = t / D, f = 34 + 62 * Math.sin(k * Math.PI * 0.9) + 14 * Math.sin(k * 23); ph += f / sr; let x = 0; if (ph >= 1) { ph -= 1 + (Math.random() - 0.5) * 0.35; amp = 0.55 + Math.random() * 0.45; x = amp * 40; } x += noise() * 0.25; return R.reduce((s, [r, g]) => s + r(x) * g, 0) * Math.sin(Math.min(1, k * 1.04) * Math.PI) ** 0.7; }), 0.34);
  },
  // Sello de madera sobre papel y mesa
  stamp(sr) { const body = ring(sr, 88, 4), wood = ring(sr, 250, 7), top = ring(sr, 560, 6), paper = low(sr, 1500); return level(make(sr, 0.3, (t) => { const x = noise() * Math.exp(-t * 260) * 26; return body(x) * 9 + wood(x) * 5 + top(x) * 3 + paper(noise()) * Math.exp(-t * 55) * 0.5; }), 0.8); },
  // Gancho de alambre que corre por el tubo y choca con el de al lado
  hanger(sr) {
    const R = [[2350, 60, 1], [3890, 80, 0.6], [5630, 90, 0.32]].map(([f, q, g]) => [ring(sr, f, q), g]), slide = ring(sr, 3100, 2.2), hits = [0.075, 0.12, 0.148].map((h) => Math.round(h * sr));
    return level(make(sr, 0.42, (t, i) => { const h = hits.indexOf(i), x = h < 0 ? 0 : 60 * [1, 0.5, 0.25][h]; return R.reduce((s, [r, g]) => s + r(x) * g, 0) + slide(noise()) * 0.5 * Math.sin(Math.min(1, t / 0.13) * Math.PI); }), 0.26);
  },
  // Trinquete de la rueda
  tick(sr) { const a = ring(sr, 1250, 8), b = ring(sr, 2700, 9); return level(make(sr, 0.07, (t, i) => { const x = i < 10 ? 20 : noise() * Math.exp(-t * 700) * 2; return a(x) + b(x) * 0.5; }), 0.34); },
  // Surco para rayar: una nota corta que se repite, con el roce de la aguja. Se toca más rápido o más lento según la mano
  groove(sr) {
    const V = [[640, 7, 1], [1180, 9, 0.6], [2500, 8, 0.25]].map(([f, q, g]) => [ring(sr, f, q), g]), hiss = ring(sr, 2100, 1.2);
    return level(make(sr, 0.6, (t) => { const env = 0.25 + 0.75 * Math.max(0, Math.sin(t / 0.3 * Math.PI)) ** 2, saw = ((t * 150) % 1) * 2 - 1 + (((t * 226.7) % 1) * 2 - 1) * 0.5; return V.reduce((s, [r, g]) => s + r(saw) * g * 6, 0) * env + hiss(noise()) * 0.55; }), 0.6);
  },
};

let ctx = null, out = null, off = false; const bank = {}, subs = new Set();
try { off = localStorage.getItem('sound') === '0'; } catch {}
export const muted = () => off;
export const onMute = (fn) => { subs.add(fn); fn(off); };
export function setMuted(v) { off = v; try { localStorage.setItem('sound', v ? '0' : '1'); } catch {} if (out) out.gain.setTargetAtTime(v ? 0 : 0.55, ctx.currentTime, 0.015); subs.forEach((f) => f(v)); if (!v) { wake(); play('tick'); } }

// Los navegadores solo dejan sonar tras un toque: hay que llamarla dentro del gesto
export function wake() {
  if (off) return null;
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = 0.55; out.connect(ctx.destination);
      // iPhone solo desbloquea el audio al levantar el dedo
      for (const ev of ['pointerup', 'touchend', 'click']) document.addEventListener(ev, () => { if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {}); }, { passive: true });
      document.addEventListener('visibilitychange', () => (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {}));
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  } catch { ctx = null; }
  return ctx;
}
const buffer = (name) => { if (bank[name]) return bank[name]; const d = SOUNDS[name](ctx.sampleRate), b = ctx.createBuffer(1, d.length, ctx.sampleRate); b.copyToChannel(d, 0); return (bank[name] = b); };
const last = {};
export function play(name, { gain = 1, rate = 1, gap = 60 } = {}) {
  if (off || !ctx || performance.now() - (last[name] || -1e4) < gap) return; last[name] = performance.now();
  // Un poco distinto cada vez, como en la vida real
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buffer(name); s.playbackRate.value = rate * (0.95 + Math.random() * 0.1); g.gain.value = gain; s.connect(g).connect(out); s.start();
}

// Rayado: suena mientras la mano mueve el disco y calla apenas se queda quieta
let sc = null;
export const scratch = {
  start() { if (!wake() || sc) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buffer('groove'); s.loop = true; g.gain.value = 0; s.connect(g).connect(out); s.start(); sc = { s, g }; },
  move(speed) { if (!sc) return; const t = ctx.currentTime, v = Math.min(1, Math.abs(speed) / 14), g = sc.g.gain; g.cancelScheduledValues(t); g.setTargetAtTime(v < 0.02 ? 0 : 0.18 + v * 0.62, t, 0.012); g.setTargetAtTime(0, t + 0.06, 0.03); sc.s.playbackRate.setTargetAtTime(0.35 + v * 2.1, t, 0.02); },
  stop() { if (!sc) return; const { s, g } = sc, t = ctx.currentTime; sc = null; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.02); s.stop(t + 0.2); },
};
