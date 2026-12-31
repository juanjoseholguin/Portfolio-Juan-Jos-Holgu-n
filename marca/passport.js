// Pasaporte: un sello de madera estampa cada etapa y quien visita puede dejar el suyo
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createStage, canvasTex, wood, calm } from './stage.js';
import { wake, play } from './sfx.js';

const W = 1024, H = 720, PW = 2.5, PD = PW * H / W, F = (w, s) => `${w} ${s}px "Bricolage Grotesque", sans-serif`;
const arc = (x, text, r, mid, dir = 1) => {
  const ws = [...text].map((c) => x.measureText(c).width + 3), tot = ws.reduce((a, b) => a + b, 0); let a = mid - (dir * tot) / r / 2;
  [...text].forEach((c, i) => { a += (dir * ws[i]) / r / 2; x.save(); x.rotate(a); x.translate(0, -dir * r); x.fillText(c, 0, 0); x.restore(); a += (dir * ws[i]) / r / 2; });
};
const fit = (x, t, y, w, size, weight = 800) => { x.font = F(weight, size); const m = x.measureText(t).width; if (m > w) x.font = F(weight, size * w / m); x.fillText(t, 0, y); };
const poly = (x, n, R, r = R, off = 0) => { x.beginPath(); for (let i = 0; i < n; i++) { const a = off + (i / n) * Math.PI * 2, q = i % 2 ? r : R; x.lineTo(Math.sin(a) * q, -Math.cos(a) * q); } x.closePath(); };

// Cada sello se dibuja en un cuadro de 360 con el centro en 0,0
const ART = {
  icesi: ['#1f3fae', (x) => { x.lineWidth = 9; x.beginPath(); x.arc(0, 0, 160, 0, 7); x.stroke(); x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 104, 0, 7); x.stroke(); x.font = F(800, 33); arc(x, 'UNIVERSIDAD ICESI', 130, 0); x.font = F(700, 27); arc(x, 'CALI, COLOMBIA', 150, 0, -1); fit(x, '2023', 2, 170, 74); fit(x, 'Interactive Media Design', 48, 172, 30, 600); }],
  carvajal: ['#12714a', (x) => { x.lineWidth = 9; x.strokeRect(-164, -104, 328, 208); x.lineWidth = 3; x.strokeRect(-150, -90, 300, 180); fit(x, 'Fundación', -38, 270, 48); fit(x, 'Carvajal', 16, 270, 66); fit(x, 'Jan – Jun 2025', 64, 250, 32, 600); }],
  besos: ['#6a2bb5', (x) => { x.lineWidth = 8; x.lineJoin = 'round'; poly(x, 32, 168, 146); x.stroke(); x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 128, 0, 7); x.stroke(); fit(x, 'Premio Equinoccio', -58, 190, 40, 600); fit(x, 'Best', -8, 200, 58); fit(x, 'Audiovisual', 40, 214, 50); fit(x, 'Oct 2025', 86, 150, 32, 600); }],
  door: ['#d23c12', (x) => { x.lineWidth = 9; x.beginPath(); x.moveTo(-112, 164); x.lineTo(-112, -52); x.arc(0, -52, 112, Math.PI, 0); x.lineTo(112, 164); x.closePath(); x.stroke(); x.beginPath(); x.arc(82, 118, 9, 0, 7); x.fill(); fit(x, 'Open', -56, 180, 70); fit(x, 'Door', 6, 180, 70); fit(x, 'Promotora Esquema', 52, 190, 34, 600); fit(x, 'Jul – Nov 2026', 92, 140, 30, 600); }],
  carrera: ['#c2136f', (x) => { x.lineWidth = 9; x.lineJoin = 'round'; poly(x, 6, 168); x.stroke(); x.lineWidth = 3; poly(x, 6, 150); x.stroke(); fit(x, 'Premio Equinoccio', -62, 200, 36, 600); fit(x, 'Best Visual', -10, 236, 58); fit(x, 'Design', 44, 210, 58); fit(x, 'Oct 2026', 92, 150, 32, 600); }],
  ta: ['#0d6a80', (x) => { x.lineWidth = 9; x.beginPath(); x.ellipse(0, 0, 172, 118, 0, 0, 7); x.stroke(); x.lineWidth = 3; x.beginPath(); x.ellipse(0, 0, 158, 104, 0, 0, 7); x.stroke(); fit(x, 'Teaching', -32, 210, 58); fit(x, 'Assistant', 20, 240, 58); fit(x, 'Since 2026', 66, 150, 32, 600); }],
};
const PLAN = [['icesi', 0, 200, 230, -0.14], ['carvajal', 0, 505, 470, 0.09], ['besos', 0, 815, 245, 0.12], ['door', 1, 205, 340, -0.08], ['carrera', 1, 520, 420, 0.1], ['ta', 1, 815, 270, -0.12]];

export async function createPassport(root) {
  const canvas = root.querySelector('canvas');
  const st = createStage(canvas, { fov: 26, dpr: 1.5, exposure: 1, strips: [['#ffffff', -7, 12, 4, 10, 6, 5], ['#fff0dc', 10, 9, -4, 6, 10, 3], ['#8fb0ff', 0, 5, 16, 18, 3, 1.4]] });
  const { scene, camera, renderer } = st; await document.fonts?.ready;
  const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, ...o });
  const book = new THREE.Group(); scene.add(book);
  const add = (p, g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };

  // Tapa de cuero con grano
  const grain = canvasTex(512, 512, (x) => { x.fillStyle = '#808080'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { x.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.2)'; x.beginPath(); x.ellipse(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 4, 1 + Math.random() * 3, Math.random() * 3, 0, 7); x.fill(); } }, false);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.repeat.set(2, 2);
  add(book, new RoundedBoxGeometry(PW + 0.17, 0.07, PD * 2 + 0.17, 5, 0.034), phys('#b32412', { roughness: 0.52, bumpMap: grain, bumpScale: 1.6, clearcoat: 0.25, clearcoatRoughness: 0.5 }), 0, 0.035, 0);

  // Hojas curvas: el papel sube y se hunde en el lomo
  const lift = (v) => 0.07 + 0.19 * Math.pow(1 - v, 1.4) * THREE.MathUtils.smoothstep(v, 0, 0.17);
  const sheet = (side, k) => { const g = new THREE.PlaneGeometry(PW - k * 0.012, PD - k * 0.012, 1, 48).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) + (side ? PD / 2 : -PD / 2); p.setZ(i, z); p.setY(i, 0.012 + lift(Math.min(1, Math.abs(z) / PD)) * (0.45 + 0.55 * k / 5)); } g.computeVertexNormals(); return g; };
  const paper = (side) => canvasTex(W, H, (x) => {
    x.fillStyle = '#f6efdd'; x.fillRect(0, 0, W, H); x.lineWidth = 1.3;
    // fondo de seguridad: rosetas y ondas finas
    for (let j = 0; j < 46; j++) { x.strokeStyle = j % 2 ? 'rgba(222,120,96,.3)' : 'rgba(70,140,160,.27)'; x.beginPath(); for (let u = 0; u <= W; u += 8) x.lineTo(u, j * 16 + Math.sin(u * 0.014 + j * 0.24) * 15 + Math.sin(u * 0.041 - j * 0.4) * 5); x.stroke(); }
    x.save(); x.translate(side ? W * 0.76 : W * 0.3, H * 0.62); for (let k = 0; k < 13; k++) { x.strokeStyle = `rgba(${side ? '70,120,180' : '205,95,120'},.24)`; x.beginPath(); for (let a = 0; a <= 6.3; a += 0.025) { const r = 60 + k * 11 + Math.sin(a * 12 + k * 0.35) * 24; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.stroke(); } x.restore();
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(side ? 0 : 1, 'rgba(90,50,20,.34)'); g.addColorStop(side ? 0.13 : 0.87, 'rgba(90,50,20,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(60,40,30,.62)'; x.font = F(600, 24); x.fillText(side ? 'holguín' : 'Juan José Holguín', 40, side ? H - 34 : 50);
  });
  const edge = phys('#e6dcc4', { roughness: 0.9, side: THREE.DoubleSide }), tex = [paper(0), paper(1)], base = tex.map((t) => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(t.image, 0, 0); return c; });
  const pages = [0, 1].map((s) => { for (let k = 0; k < 5; k++) add(book, sheet(s, k), edge).castShadow = false; const m = add(book, sheet(s, 5), phys('#ffffff', { map: tex[s], roughness: 0.78 })); m.userData.page = s; return m; });
  const hy = (z) => 0.012 + lift(Math.min(1, Math.abs(z) / PD));

  const floor = add(scene, new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: '#04103f', opacity: 0.42 })); floor.castShadow = false;
  const key = new THREE.DirectionalLight('#fff1de', 2.6); key.position.set(-3.4, 7, 1.2); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.bias = -0.0008; key.shadow.normalBias = 0.02; Object.assign(key.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 1, far: 14 }); scene.add(key);

  // Sello: mango torneado, aro de latón y goma
  const tool = new THREE.Group(); book.add(tool);
  const oak = phys('#ffffff', { map: wood('#a5602c', '#5a2c10', '#d99a5c'), roughness: 0.36, clearcoat: 0.8, clearcoatRoughness: 0.2 }), brass = phys('#e3b04b', { metalness: 0.55, roughness: 0.3 });
  add(tool, new RoundedBoxGeometry(0.72, 0.07, 0.72, 3, 0.02), phys('#2a1418', { roughness: 0.8 }), 0, 0.035, 0); add(tool, new RoundedBoxGeometry(0.78, 0.17, 0.78, 4, 0.05), oak, 0, 0.155, 0); add(tool, new THREE.CylinderGeometry(0.15, 0.18, 0.08, 40), brass, 0, 0.28, 0);
  add(tool, new THREE.LatheGeometry([[0, 0.3], [0.12, 0.3], [0.095, 0.42], [0.09, 0.54], [0.13, 0.68], [0.2, 0.8], [0.225, 0.92], [0.2, 1.04], [0.11, 1.12], [0, 1.135]].reduce((a, p, i, l) => { if (!i) return [new THREE.Vector2(...p)]; for (let k = 1; k <= 5; k++) a.push(new THREE.Vector2(...new THREE.CatmullRomCurve3(l.map((q) => new THREE.Vector3(q[0], q[1], 0))).getPoint((i - 1 + k / 5) / (l.length - 1)).toArray().slice(0, 2).map((v) => Math.max(v, 0)))); return a; }, []), 44), oak);

  // Tinta: se borra a manchas para que ninguna estampa quede perfecta
  function ink([id, page, px, py, rot]) {
    const c = document.createElement('canvas'); c.width = c.height = 400; const x = c.getContext('2d'); x.translate(200, 200); x.rotate(rot); x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    const [col, draw] = id === 'you' ? ['#111a3c', (q) => { q.lineWidth = 7; q.beginPath(); q.roundRect(-132, -62, 264, 124, 20); q.stroke(); fit(q, 'You were here', -2, 230, 44); fit(q, new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date()), 40, 210, 32, 600); }] : ART[id];
    x.fillStyle = x.strokeStyle = col; draw(x); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 1500; i++) { x.globalAlpha = Math.random() * 0.65; x.beginPath(); x.arc(Math.random() * 400, Math.random() * 400, Math.random() * 2.3, 0, 7); x.fill(); }
    for (let i = 0; i < 5; i++) { const a = Math.random() * 400, b = Math.random() * 400, g = x.createRadialGradient(a, b, 0, a, b, 90); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = 1; x.fillStyle = g; x.fillRect(0, 0, 400, 400); }
    const p = tex[page].image.getContext('2d'); p.save(); p.globalCompositeOperation = 'multiply'; p.globalAlpha = 0.9; p.drawImage(c, px - 200, py - 200); p.restore(); tex[page].needsUpdate = true;
  }

  const queue = [], REST = new THREE.Vector3(0.86, 0, 2.24), from = REST.clone(), to = new THREE.Vector3(), yours = []; let job = null, t0 = 0, done = 0, mx = 0, my = 0, rf = 0, tick = 0;
  const spot = ([, page, px, py], out) => { const z = (py / H) * PD - (page ? 0 : PD); return out.set((px / W - 0.5) * PW, hy(z), z); };
  tool.position.copy(REST); tool.scale.setScalar(0.88);
  const D = 0.82, sm = (a, b, v) => THREE.MathUtils.smoothstep(v, a, b);
  st.onResize = (w, h) => { const a = w / h; const d = Math.max(10.6, 7.7 / a); camera.position.set(0, d * 0.9, d * 0.44 + 0.26); };
  st.frame = (dt, t) => {
    if (!job && queue.length) { job = queue.shift(); t0 = t; from.copy(tool.position); rf = tool.rotation.y; spot(job, to); job.hit = false; }
    if (job) {
      const k = (t - t0) / D, m = sm(0, 0.5, k); tool.position.lerpVectors(from, to, m);
      const up = Math.sin(Math.min(1, k / 0.6) * Math.PI) * 0.55; tool.position.y = Math.max(to.y * m + from.y * (1 - m), 0) + (k < 0.6 ? up : sm(0.72, 1, k) * 0.42);
      tool.rotation.y = rf + (-job[4] - rf) * m; tool.scale.y = k > 0.58 && k < 0.74 ? 0.84 : 0.88;
      if (k >= 0.62 && !job.hit) { job.hit = true; ink(job); if (job[0] === 'you') play('stamp'); }
      if (k >= 1) { job = null; done = t; }
    } else if (tool.position.distanceTo(REST) > 0.004) { const e = 1 - Math.exp(-dt * 5); tool.position.lerp(REST, e); tool.rotation.y += (0.35 - tool.rotation.y) * e; }
    if (!calm) { book.rotation.y += (0.1 + mx * 0.08 - book.rotation.y) * 0.05; book.rotation.x += (my * 0.03 - book.rotation.x) * 0.05; }
    if (job || t - done < 2 || tick++ % 6 === 0) renderer.shadowMap.needsUpdate = true;
    camera.lookAt(0, 0.1, 0.26);
  };
  addEventListener('pointermove', (e) => { mx = (e.clientX / innerWidth) * 2 - 1; my = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  const leave = (page, px, py) => {
    wake();
    const s = ['you', page, Math.max(150, Math.min(W - 150, px)), Math.max(80, Math.min(H - 80, py)), (Math.random() - 0.5) * 0.5]; yours.push(s);
    if (yours.length > 6) { yours.splice(0, 6); tex.forEach((x, i) => { x.image.getContext('2d').drawImage(base[i], 0, 0); x.needsUpdate = true; }); PLAN.forEach(ink); }
    if (calm) { ink(s); play('stamp'); st.redraw(); } else if (queue.length < 8) queue.push(s);
  };
  canvas.addEventListener('click', (e) => { const b = canvas.getBoundingClientRect(); v2.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2); ray.setFromCamera(v2, camera); const h = ray.intersectObjects(pages)[0]; if (h) leave(h.object.userData.page, h.uv.x * W, (1 - h.uv.y) * H); });
  canvas.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); leave(Math.random() > 0.5 ? 1 : 0, Math.random() * W, Math.random() * H); } });
  if (calm) PLAN.forEach(ink);
  await st.start();
  if (!calm) new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); queue.push(...PLAN); } }, { threshold: 0.35 }).observe(canvas);
}
