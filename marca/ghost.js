import { lite } from './stage.js';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// Glitch: fantasmita pixel en 3D (vóxeles) con gafas de sol. Flota por la página,
// cambia de lado entre secciones, mira el cursor y comenta cada parte.
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

const LINES = {
  hero: "Yo! I'm Glitch. Let me show you around.",
  about: 'This is Juan. Pull his badge.',
  services: 'Here is what he can do for you.',
  op: 'Help Nico give them their colour back.',
  od: 'Knock twice. Someone will open.', xp: 'Leave a stamp in his passport.', 'tools-rail': 'My outfit rotation. Try one on.',
  roulette: 'Spin it. Every card is a case study.',
  sketch: 'Watch it draw itself as you scroll.',
  toolbox: 'Drop a coin, get a tool.',
  'tv-sec': 'Award-winning stop motion. Press play.',
  city: 'Cali at night. Those screens play his games.',
  awards: 'The hall of fame. Fancy, right?',
  ask: 'Ask me anything about Juan. I know it all.',
  contact: 'Your turn. Say hi to Juan!',
};

// Mapa del fantasma (14×14). X cuerpo, G gafas, L brillo, M boca, C mejillas
const BODY = [
  '.....XXXX.....',
  '...XXXXXXXX...',
  '..XXXXXXXXXX..',
  '.XXXXXXXXXXXX.',
  '.XGGGGGGGGGGX.',
  'XXGGLGXXGLGGXX',
  'XXXGGXXXXGGXXX',
  'XXXXXXXXXXXXXX',
  'XXCXXXXXXXXCXX',
  'XXXXXMXXMXXXXX',
  'XXXXXXMMXXXXXX',
  'XXXXXXXXXXXXXX',
];
const SKIRT = [
  ['XX.XXX..XXX.XX', 'X...XX..XX...X'],
  ['XXX.XXXXXX.XXX', '.X...XXXX...X.'],
];

export function createGhost() {
  const wrap = document.createElement('div');
  wrap.className = 'buddy';
  wrap.innerHTML = '<p class="buddy-say" role="status"></p><canvas aria-label="Glitch, a 3D pixel ghost with sunglasses. Click him."></canvas>';
  document.body.append(wrap);
  const canvas = wrap.querySelector('canvas'), bubble = wrap.querySelector('.buddy-say');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); renderer.debug.checkShaderErrors = import.meta.env.DEV;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(26, 0.8, 0.1, 50);
  camera.position.set(0, 0.2, 7.5);
  const key = new THREE.DirectionalLight('#ffffff', 1.6); key.position.set(3, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight('#ff4fd8', 2.2); rim.position.set(-4, 1, -3); scene.add(rim);
  const rim2 = new THREE.DirectionalLight('#5cf2ff', 1.4); rim2.position.set(4, -1, -3); scene.add(rim2);

  const S = 0.14, D = 4; // tamaño de vóxel y profundidad
  const COLORS = { X: '#2347e8', G: '#0c0c12', L: '#d7ff3a', M: '#0c1a6b', C: '#ff7ab8' };
  const geo = new THREE.BoxGeometry(S * 0.94, S * 0.94, S * 0.94);
  const mat = new THREE.MeshPhysicalMaterial({ roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.15 });
  const build = (rows) => {
    const cells = [];
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === '.') return;
      for (let z = 0; z < D; z++) cells.push([x, y, z, z === D - 1 ? ch : 'X']);
      if (ch === 'G' || ch === 'L') cells.push([x, y, D, ch]); // las gafas sobresalen
    }));
    const m = new THREE.InstancedMesh(geo, mat, cells.length);
    const o = new THREE.Object3D(), c = new THREE.Color();
    cells.forEach(([x, y, z, ch], i) => {
      o.position.set((x - 6.5) * S, (6.5 - y) * S, (z - D / 2) * S); o.updateMatrix();
      m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(COLORS[ch]));
    });
    return m;
  };
  const ghost = new THREE.Group(); scene.add(ghost);
  ghost.add(build(BODY));
  const skirts = SKIRT.map((rows) => { const m = build([...Array(12).fill('..............'), ...rows]); ghost.add(m); return m; });

  // Sombra suave
  const sc = document.createElement('canvas'); sc.width = sc.height = 128;
  const g = sc.getContext('2d'), grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(20,10,60,.35)'); grd.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -1.45; scene.add(shadow);

  const resize = () => { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  resize(); addEventListener('resize', resize);

  let sayTimer;
  const say = (text) => { bubble.textContent = text; bubble.classList.remove('show'); void bubble.offsetWidth; bubble.classList.add('show'); clearTimeout(sayTimer); sayTimer = setTimeout(() => bubble.classList.remove('show'), 3600); };

  let t = 0, vel = 0, lastY = scrollY, spin = 0, moveT = 0, facing = 0;
  const look = { x: 0, y: 0 }, target = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    target.x = clamp((e.clientX - (r.left + r.width / 2)) / (innerWidth / 2), -1, 1);
    target.y = clamp((e.clientY - (r.top + r.height / 2)) / (innerHeight / 2), -1, 1);
  });
  const quips = ['Deal with it 😎', 'Boo! Did I scare you?', 'Waka waka.', 'Hire Juan, trust me.', 'Pixel perfect.'];
  canvas.addEventListener('click', () => { spin = 1; say(quips[(Math.random() * quips.length) | 0]); });

  // Glitch busca siempre un hueco: mide el texto, los botones y las piezas que hay en pantalla y se va a la esquina más libre.
  // Si no hay ninguna libre del todo, se asoma desde abajo en la que menos estorbe.
  let current = '', spot = null;
  const TEXT = 'h1,h2,h3,p,li,dt,dd,a,button,label,input,textarea,summary,time,b,small,figcaption', PIECE = '.cs-card img, .tcard, .garment.cur, .wcard.cur, .hello, .tv70, .op-game, .cream-sign, [data-passport] canvas, .ask-box, form';
  const range = document.createRange();
  function busy() {
    const out = [], root = document.querySelector('.rl-zoom:not([hidden])');
    const scopes = root ? [root] : [...document.querySelectorAll('main > *, body > section, footer, .nav')].filter((s) => { const r = s.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.height; });
    const push = (r) => { if (r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth) out.push(r); };
    for (const s of scopes) {
      for (const el of s.querySelectorAll(TEXT)) {
        const b = el.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight || !b.width || el.closest('[aria-hidden="true"]') || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        if (/^(A|BUTTON|INPUT|TEXTAREA)$/.test(el.tagName)) { push(b); continue; }
        for (const n of el.childNodes) if (n.nodeType === 3 && n.data.trim()) { range.selectNodeContents(n); for (const r of range.getClientRects()) push(r); }
          else if (n.nodeType === 1 && /^(SPAN|I|EM)$/.test(n.tagName)) { range.selectNodeContents(n); for (const r of range.getClientRects()) push(r); }
      }
      for (const el of s.querySelectorAll(PIECE)) push(el.getBoundingClientRect());
    }
    return out;
  }
  const hits = (a, list) => { let s = 0; for (const r of list) { const w = Math.min(a.right, r.right + 6) - Math.max(a.left, r.left - 6), h = Math.min(a.bottom, r.bottom + 6) - Math.max(a.top, r.top - 6); if (w > 0 && h > 0) s += w * h; } return s; };
  const box = (l, t, w, h) => ({ left: l, top: t, right: l + w, bottom: t + h });
  function place(force) {
    if (document.body.classList.contains('zipped')) return;
    const list = busy(), w = wrap.offsetWidth, h = wrap.offsetHeight, W = document.documentElement.clientWidth, H = innerHeight, L = 8, R = W - w - 8, B = H - h - 4;
    const body = (s) => box(s.x + w * 0.12, s.y + h * 0.14, w * 0.76, Math.min(h * 0.78, H - s.y - h * 0.14));
    const ys = [B, H * 0.6 - h / 2, H * 0.4 - h / 2, Math.max(76, H * 0.12)], spots = [];
    ys.forEach((y, i) => { spots.push({ x: R, y, c: i * 3 }, { x: L, y, c: i * 3 + 1 }); });
    if (W > 1000) for (const f of [0.75, 0.5, 0.25]) spots.push({ x: W * f - w / 2, y: B, c: 6 });
    for (const x of [R, L, W / 2 - w / 2]) spots.push({ x, y: H - h * 0.42, c: 40, peek: true });
    const cost = (s) => hits(body(s), list) * (s.peek ? 1.5 : 1);
    if (spot && !force && !spot.peek && Math.abs(spot.W - W) < 2 && Math.abs(spot.H - H) < 2 && cost(spot) < 1) return bubbleAt(list, w, h, W);
    let best = null; for (const s of spots) { const v = cost(s) + s.c + (spot && Math.hypot(s.x - spot.x, s.y - spot.y) < 4 ? -2 : 0); if (!best || v < best.v) best = { ...s, v }; }
    if (!spot || Math.hypot(best.x - spot.x, best.y - spot.y) > 4) { if (spot) { moveT = 0.9; facing = best.x < spot.x ? -1 : 1; } wrap.style.translate = `${Math.round(best.x)}px ${Math.round(best.y)}px`; }
    spot = { ...best, W, H }; bubbleAt(list, w, h, W);
  }
  // El globo va arriba o al lado, donde no pise nada; si no cabe, Glitch se queda callado
  function bubbleAt(list, w, h, W) {
    const bw = bubble.offsetWidth, bh = bubble.offsetHeight, left = spot.x + w / 2 < W / 2, ax = left ? spot.x + w * 0.15 : spot.x + w * 0.85 - bw, sx = left ? spot.x + w * 0.92 : spot.x + w * 0.08 - bw;
    const opts = [['up', box(ax, spot.y + h * 0.1 - bh, bw, bh)], ['side', box(sx, spot.y + h * 0.36, bw, bh)]].filter(([, b]) => b.left > 6 && b.right < W - 6 && b.top > 70 && b.bottom < innerHeight - 4).map(([k, b]) => [k, b, hits(b, list)]).sort((a, b) => a[2] - b[2]);
    const o = opts[0]; bubble.classList.toggle('mute', !o || o[2] > 1); if (!o) return;
    bubble.style.left = `${Math.round(o[1].left - spot.x)}px`; bubble.style.top = `${Math.round(o[1].top - spot.y)}px`; bubble.dataset.at = `${o[0]}-${left ? 'l' : 'r'}`;
  }
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const name = [...e.target.classList].find((c) => LINES[c]);
    if (!name || name === current) return;
    current = name; say(LINES[name]); place();
  }), { rootMargin: '-48% 0px -48% 0px' });
  Object.keys(LINES).forEach((c) => document.querySelectorAll('section.' + c).forEach((s) => io.observe(s)));
  // Mientras se baja revisa cada tanto; al parar, confirma. En reposo mira de vez en cuando por si algo cambió solo
  let beat = 0, settle = 0; const check = () => { beat = performance.now(); place(); };
  addEventListener('scroll', () => { clearTimeout(settle); settle = setTimeout(() => { check(); settle = setTimeout(check, 750); }, 160); if (performance.now() - beat > 900) check(); }, { passive: true });
  addEventListener('resize', () => place(true)); setInterval(() => { if (!document.hidden && performance.now() - beat > 1400) check(); }, 1500); place(true);
  setTimeout(() => say(LINES.hero), 700);

  let shot = 0; const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    if (document.body.classList.contains('zipped') || performance.now() - shot < 30) return;
    shot = performance.now(); const dt = Math.min(clock.getDelta(), 1 / 20);
    if (document.hidden) return;
    t += dt;
    const v = (scrollY - lastY) / Math.max(dt, 1 / 120); lastY = scrollY;
    vel += (clamp(v / 1800, -1, 1) - vel) * 0.08;
    moveT = Math.max(0, moveT - dt);
    const frameIdx = Math.floor(t * 4) % 2;
    skirts.forEach((m, i) => (m.visible = i === frameIdx));
    look.x += (target.x - look.x) * 0.07; look.y += (target.y - look.y) * 0.07;
    const fy = moveT > 0 ? facing * 0.9 : look.x * 0.5;
    ghost.rotation.y += (fy - ghost.rotation.y) * 0.1 + (spin > 0 ? dt * 14 * spin : 0);
    if (spin > 0) { spin = Math.max(0, spin - dt * 1.4); if (spin === 0) ghost.rotation.y %= Math.PI * 2; }
    ghost.rotation.x = clamp(look.y * 0.25 + vel * 0.4, -0.4, 0.4);
    ghost.rotation.z = Math.sin(t * 1.3) * 0.06 - look.x * 0.05;
    ghost.position.y = Math.sin(t * 2.2) * 0.12 + (moveT > 0 ? Math.abs(Math.sin(t * 9)) * 0.15 : 0);
    shadow.scale.setScalar(1 - ghost.position.y * 0.5);
    shadow.material.opacity = 0.8 - ghost.position.y;
    renderer.render(scene, camera);
  });
}
