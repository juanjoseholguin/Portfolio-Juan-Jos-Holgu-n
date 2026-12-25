// Un pedacito de Overprint: Nico corre por las azoteas y la ciudad se redibuja en cuatro estilos.
// Los dibujos salen del juego 3D (public/overprint): 25 cuadros por estilo, en celdas de 360.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const H = 540, CELL = 360, SIZE = 284, FOOT = 0.925;      // alto lógico, celda, tamaño en pantalla, línea de los pies
const RUN = 0, JUMP = 12, FLIP = 13, FOLK = 19, BLANK = 23;
const N = '#120a2b';
const LOOK = [
  { body: '#3a1a8c', top: '#ff9a4d', line: N, win: ['#ffd84a', '#38d5ff', '#ff5fb0', '#241062', '#241062'], bits: ['#00c8f0', '#ff2a7f', '#ffd21f', '#fff'] },
  { body: '#e9e4d6', top: '#f7f3e8', line: '#4b4757', win: ['#d2ccbd', '#f4f0e4', '#bdb7ab'], bits: ['#4b4757', '#fff', '#a9a498'] },
  { body: '#ff4552', top: '#ffd92b', line: '#1a1450', win: ['#ffd92b', '#1f4fe0', '#ffecc4', '#1a1450'], bits: ['#1f4fe0', '#ffd92b', '#fff'] },
  { body: '#f4f4f4', top: '#fff', line: '#08060c', win: ['#e8142c', '#08060c', '#08060c'], bits: ['#e8142c', '#08060c', '#fff'] },
];
const WORDS = ['WHAM!', 'POW!', 'PRINTED!'];
const img = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (l) => l[(Math.random() * l.length) | 0];

export async function createOverprint(root) {
  const cv = root.querySelector('canvas'), x = cv.getContext('2d'), tabs = [...root.querySelectorAll('[data-style]')], score = root.querySelector('[data-score]'), hint = root.querySelector('.op-hint');
  const art = [], load = (s) => (art[s] ??= Promise.all([img(`/overprint/nico-${s}.webp`), img(`/overprint/city-${s}.webp`)]).then((a) => (art[s].ok = a)).catch((e) => { art[s] = null; throw e; }));
  await Promise.all([load(0), document.fonts.load('40px "Op Title"', 'WHAM')]);
  let W = 960, k = 1, style = 0, prev = 0, wipe = 1, t = 0, cam = 0, dist = 0, played = false, idle = 0, autoT = 0, saved = 0, shake = 0, camY = 0, want = null;
  const me = { x: 0, y: 300, vy: 0, jumps: 0, flip: 0, ground: true, fell: 0 };
  let roofs = [], bits = [], words = [], trail = [];

  function size() {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    const r = Math.min(devicePixelRatio, 2, Math.sqrt(1.7e6 / (w * h)));
    cv.width = Math.round(w * r); cv.height = Math.round(h * r); k = cv.height / H; W = cv.width / k; draw();
  }
  const speed = () => Math.min(W * 0.42, 330);
  function addRoof(first) {
    const l = roofs.at(-1), v = speed(), w = first ? W * 1.1 : rnd(v * 1.7, v * 2.7), rx = l ? l.x + l.w + rnd(v * 0.34, v * 0.62) : -W * 0.35, y = first ? 420 : Math.max(385, Math.min(462, l.y + rnd(-46, 46)));
    const rf = { x: rx, y, w, win: Array.from({ length: Math.ceil(w / 46) * 4 }, () => Math.random()), folk: [] };
    if (!first) rf.folk.push({ x: rx + w * rnd(0.42, 0.74), who: Math.random() < 0.5 ? 0 : 1, on: false, hop: 0 });
    roofs.push(rf);
  }
  function reset() { roofs = []; addRoof(true); while (roofs.at(-1).x < W * 2.4) addRoof(); me.x = 0; me.y = 420; }

  function jump() {
    if (me.fell) return;
    if (me.ground) { me.vy = -760; me.ground = false; me.jumps = 1; me.flip = 0; }
    else if (me.jumps < 2) { me.vy = -610; me.jumps = 2; me.flip = 0.001; burst(me.x, me.y - 60, 7); }
  }
  function play() { idle = 0; if (!played) { played = true; root.classList.add('played'); if (hint) hint.textContent = 'Jump twice for a flip. Touch the blank neighbours to give them their colour back.'; } }
  function setStyle(s, byUser) {
    if (byUser) { autoT = -6; }
    if (wipe < 1) { want = byUser ? s : want; return; }
    if (s === style) return;
    load(s).then(() => {
      if (s === style || wipe < 1) return;
      prev = style; style = s; wipe = calm ? 1 : 0; root.dataset.look = s;
      tabs.forEach((b, i) => b.setAttribute('aria-pressed', i === s)); if (!raf) draw();
    }).catch(() => {});
  }
  function burst(px, py, n) { for (let i = 0; i < n; i++) bits.push({ x: px, y: py, vx: rnd(-260, 330), vy: rnd(-420, 60), r: rnd(6, 17), a: rnd(0, 6), va: rnd(-9, 9), life: rnd(0.5, 1), c: Math.random() }); }

  function step(dt) {
    t += dt; idle += dt; autoT += dt;
    const v = speed(), slow = style === 3 ? 0.72 : 1; dt *= slow;
    if (wipe < 1) wipe = Math.min(1, wipe + dt / slow * 1.7); else if (want !== null) { const s = want; want = null; setStyle(s, true); }
    const auto = !played || idle > 5;
    if (autoT > 4.5 && auto) { autoT = 0; setStyle((style + 1) % 4); }
    me.x += v * dt; dist = me.x;
    const under = roofs.find((r) => me.x > r.x - 14 && me.x < r.x + r.w + 14);
    if (auto && me.ground && under && me.x > under.x + under.w - v * 0.13) jump();
    if (auto && !me.ground && me.jumps === 1 && me.vy > 120) { const nx = roofs.find((r) => r.x + r.w > me.x + 20); if (nx && (me.x + v * 0.2 < nx.x || Math.sin(dist) > 0.55)) jump(); }
    if (!me.ground) {
      const y0 = me.y; me.vy += 1900 * dt; me.y += me.vy * dt;
      if (under && me.vy > 0 && y0 <= under.y + 16 && me.y >= under.y) { me.y = under.y; me.vy = 0; me.ground = true; me.jumps = 0; me.flip = 0; }
      if (me.flip) me.flip += dt * 2.1;
    } else if (!under) { me.ground = false; me.jumps = Math.max(me.jumps, 1); } else me.y = under.y;
    if (me.y > H + 260) {                                    // se cayó: vuelve a dibujarse en la siguiente azotea
      const nx = roofs.find((r) => r.x + r.w * 0.5 > me.x) || roofs.at(-1); me.x = nx.x + 60; me.y = nx.y - 190; me.vy = 0; me.jumps = 1; me.flip = 0; shake = 0.3; trail = [];
      words.push({ s: 'WHOOPS!', x: me.x + 90, y: nx.y - 230, t: 0 }); burst(me.x, me.y, 12);
    }
    cam += (me.x - W * (W < 620 ? 0.3 : 0.32) - cam) * Math.min(1, dt * 9);
    camY += (Math.max(0, 268 - me.y) - camY) * Math.min(1, dt * 8);                 // si sube mucho, la cámara lo sigue
    for (const r of roofs) for (const f of r.folk) {
      if (f.on) { f.hop += dt; continue; }
      if (Math.abs(f.x - me.x) < 62 && me.y > r.y - 190 && me.y < r.y + 30) {
        f.on = true; saved++; if (played && score) score.textContent = saved; shake = 0.16;
        burst(f.x, r.y - 120, 20); words.push({ s: WORDS[saved % 3], x: f.x, y: r.y - 262, t: 0 });
      }
    }
    while (roofs.at(-1).x < cam + W * 1.7) addRoof(); while (roofs[0].x + roofs[0].w < cam - W * 0.4) roofs.shift();
    bits = bits.filter((b) => (b.life -= dt) > 0); for (const b of bits) { b.vy += 1100 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; }
    words = words.filter((w) => (w.t += dt) < 0.95); shake = Math.max(0, shake - dt);
    trail.push([me.x, me.y, frame()]); if (trail.length > 14) trail.shift();
  }
  const frame = () => { if (me.flip && me.flip < 1) return FLIP + ((me.flip * 6) | 0) % 6; if (!me.ground) return JUMP; return RUN + ((me.x / speed() * 17) | 0) % 12; };
  const cell = (a, f, px, py, s = SIZE) => x.drawImage(a, (f % 5) * CELL, ((f / 5) | 0) * CELL, CELL, CELL, px - s / 2, py - s * FOOT, s, s);

  function scene(s) {
    const a = art[s]?.ok; if (!a) return; const [nico, city] = a, L = LOOK[s], tick = (t * (s === 1 ? 8 : 12)) | 0, wob = s === 1 ? (tick % 3) - 1 : 0;
    // ciudad: se corre despacio de un lado a otro
    const ch = H * 1.06, cw = ch * city.width / city.height, room = Math.max(0, cw - W), off = room * (0.5 - 0.5 * Math.cos(cam / 5200 + 0.9));
    if (cw >= W) x.drawImage(city, -off, -30 + Math.min(28, camY * 0.2), cw, ch); else x.drawImage(city, 0, 0, W, W * city.height / city.width);
    if (s === 1) { x.fillStyle = 'rgb(244 240 228 / .28)'; x.fillRect(0, 0, W, H); }
    x.save(); x.translate(-cam, camY); x.lineJoin = 'round';
    for (const r of roofs) {
      if (r.x > cam + W + 40 || r.x + r.w < cam - 40) continue;
      x.fillStyle = L.body; x.fillRect(r.x, r.y, r.w, H - r.y + 20);
      if (s === 1) { x.strokeStyle = 'rgb(75 71 87 / .34)'; x.lineWidth = 1.6; x.save(); x.beginPath(); x.rect(r.x, r.y, r.w, H); x.clip(); x.beginPath(); for (let i = -140; i < r.w; i += 11) { x.moveTo(r.x + i + wob * 2, H); x.lineTo(r.x + i + 150 + wob * 2, r.y); } x.stroke(); x.restore(); }
      for (let i = 0, c = 0; i < r.w - 50; i += 46) for (let j = 0; j < 3; j++, c++) { x.fillStyle = L.win[(r.win[c % r.win.length] * L.win.length) | 0]; x.fillRect(r.x + 16 + i, r.y + 40 + j * 44, 27, 25); if (s === 1) { x.strokeStyle = L.line; x.strokeRect(r.x + 16 + i + wob, r.y + 40 + j * 44, 27, 25); } }
      x.fillStyle = L.top; x.strokeStyle = L.line; x.lineWidth = s === 1 ? 2.4 : 5; x.fillRect(r.x - 9, r.y - 3, r.w + 18, 21); x.strokeRect(r.x - 9 + wob, r.y - 3, r.w + 18, 21);
      x.beginPath(); x.moveTo(r.x, r.y + 18); x.lineTo(r.x, H + 20); x.moveTo(r.x + r.w, r.y + 18); x.lineTo(r.x + r.w, H + 20); x.stroke();
      for (const f of r.folk) cell(nico, f.on ? FOLK + f.who * 2 + 1 : BLANK + f.who, f.x, r.y + 4 - (f.on ? Math.abs(Math.sin(f.hop * 8)) * 20 : 0), SIZE * 0.96);
    }
    const f = frame();
    if (s === 0 && !me.ground) for (const [i, g] of [[trail.length - 13, 0.22], [trail.length - 7, 0.4]]) { const q = trail[i]; if (q) { x.globalAlpha = g; cell(nico, q[2], q[0], q[1] + 5); } } x.globalAlpha = 1;
    cell(nico, f, me.x + wob, me.y + 5);
    for (const b of bits) { x.save(); x.translate(b.x, b.y); x.rotate(b.a); x.fillStyle = L.bits[(b.c * L.bits.length) | 0]; x.beginPath(); x.moveTo(-b.r, b.r * 0.7); x.lineTo(b.r, b.r * 0.4); x.lineTo(-b.r * 0.2, -b.r); x.fill(); x.restore(); }
    for (const w of words) {
      const z = Math.min(1, w.t * 9) * (1 + Math.max(0, 0.14 - w.t) * 3); x.save(); x.translate(Math.max(w.x, cam + 150), w.y - w.t * 26); x.rotate(-0.09); x.scale(z, z); x.globalAlpha = Math.min(1, (0.95 - w.t) * 6); x.font = '46px "Op Title"'; x.textAlign = 'center'; x.lineWidth = 12; x.strokeStyle = s === 1 ? '#fbf8ef' : N; x.strokeText(w.s, 0, 0);
      if (s === 0) { x.fillStyle = '#00c8f0'; x.fillText(w.s, -4, -2); x.fillStyle = '#ff2a7f'; x.fillText(w.s, 4, 2); } x.fillStyle = ['#fff', '#38343f', '#ffd92b', '#ff2238'][s]; x.fillText(w.s, 0, 0); x.restore();
    }
    x.restore();
  }
  function draw() {
    x.setTransform(k, 0, 0, k, shake ? rnd(-5, 5) * k : 0, shake ? rnd(-4, 4) * k : 0);
    if (wipe >= 1) return scene(style);
    scene(prev); const e = wipe * wipe * (3 - 2 * wipe), q = e * (W + 260) - 130;   // cortina diagonal
    x.save(); x.beginPath(); x.moveTo(-60, -20); x.lineTo(q + 120, -20); x.lineTo(q - 120, H + 20); x.lineTo(-60, H + 20); x.closePath(); x.clip(); scene(style); x.restore();
    x.lineWidth = 12; x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(q + 120, -20); x.lineTo(q - 120, H + 20); x.stroke();
  }

  let raf = 0, last = 0;
  const loop = (now) => { raf = requestAnimationFrame(loop); const dt = Math.min(0.034, (now - last) / 1000 || 0.016); last = now; step(dt); draw(); };
  const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }, stop = () => { cancelAnimationFrame(raf); raf = 0; };
  let seen = false;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen) stop(); else if (!calm || played) go(); }, { threshold: 0.05 }).observe(cv);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else if (seen && (!calm || played)) go(); });

  cv.addEventListener('pointerdown', () => { play(); go(); jump(); });
  cv.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) { play(); go(); jump(); } }
    else if (/^[1-4]$/.test(e.key)) { play(); setStyle(+e.key - 1, true); }
  });
  tabs.forEach((b, i) => b.addEventListener('click', () => setStyle(i, true)));
  reset(); size(); new ResizeObserver(size).observe(cv);
  const later = () => [1, 2, 3].reduce((p, s) => p.then(() => load(s)), Promise.resolve()).catch(() => {});
  window.requestIdleCallback ? requestIdleCallback(later, { timeout: 1500 }) : setTimeout(later, 400);
  if (import.meta.env.DEV) root.op = { me, step, draw, setStyle, get s() { return { style, saved, played, wipe, n: roofs.length }; } };
}
