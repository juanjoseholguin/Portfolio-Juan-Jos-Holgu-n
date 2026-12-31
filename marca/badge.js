// Carné colgado de su cinta: cuerda con física, se jala y se balancea
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createStage, canvasTex, calm } from './stage.js';

export async function createBadge(root) {
  const canvas = root.querySelector('canvas');
  let st; try { st = createStage(canvas, { fov: 26, dpr: 1.5, shadows: false, exposure: 1.05, strips: [['#ffffff', -8, 10, 8, 12, 5, 6], ['#9fc0ff', 14, 2, 6, 4, 14, 4], ['#ff9ad8', -14, -4, 6, 3, 12, 3], ['#ffffff', 0, 0, 20, 2, 16, 2]] }); } catch { canvas.remove(); root.innerHTML = '<img class="me-flat" src="/juan-2026-12.webp" alt="Portrait of Juan José Holguín" />'; return; }
  const { scene, camera } = st; camera.position.set(0, 0, 13);
  const photo = new Image(); photo.src = '/juan-2026-12.webp'; await Promise.all([photo.decode().catch(() => {}), document.fonts?.ready]);
  const front = canvasTex(900, 1300, (x, W, H) => {
    x.fillStyle = '#f5f1e8'; x.fillRect(0, 0, W, H); x.fillStyle = '#ff5a1f'; x.fillRect(0, 0, W, 210);
    x.fillStyle = '#16130f'; x.font = '800 104px "Bricolage Grotesque", sans-serif'; x.fillText('holguín', 56, 166);
    const a = photo.naturalWidth / photo.naturalHeight || 1, bw = W - 112, bh = 640; let sw = photo.naturalWidth, s2 = photo.naturalHeight; if (a > bw / bh) sw = s2 * (bw / bh); else s2 = sw / (bw / bh);
    x.save(); x.beginPath(); x.roundRect(56, 266, bw, bh, 30); x.clip(); x.fillStyle = '#c9d2ea'; x.fillRect(56, 266, bw, bh); if (photo.naturalWidth) x.drawImage(photo, (photo.naturalWidth - sw) / 2, (photo.naturalHeight - s2) * 0.15, sw, s2, 56, 266, bw, bh); x.restore();
    x.fillStyle = '#16130f'; x.font = '800 84px "Bricolage Grotesque", sans-serif'; x.fillText('Juan José Holguín', 56, 1026, bw);
    x.font = '500 46px "Inter Tight", sans-serif'; x.fillText('UI/UX designer who codes', 56, 1096); x.fillStyle = '#6a6256'; x.fillText('Cali, Colombia', 56, 1156);
    x.fillStyle = '#16130f'; let u = 56; while (u < W - 60) { const w = 3 + ((u * 7) % 11); x.fillRect(u, 1196, w, 62); u += w + 4 + ((u * 3) % 7); }
  });
  const strapTex = canvasTex(128, 1024, (x, W, H) => { x.fillStyle = '#16130f'; x.fillRect(0, 0, W, H); for (let i = 0; i < H; i += 4) { x.fillStyle = i % 8 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.25)'; x.fillRect(0, i, W, 2); } x.fillStyle = '#ffc21a'; x.font = '800 66px "Bricolage Grotesque", sans-serif'; x.textAlign = 'center'; for (const y of [256, 768]) { x.save(); x.translate(W / 2 + 22, y); x.rotate(-Math.PI / 2); x.fillText('holguín', 0, 0); x.restore(); } });
  strapTex.wrapT = THREE.RepeatWrapping;
  const phys = (color, o) => new THREE.MeshPhysicalMaterial({ color, ...o }), chrome = phys('#eeeef2', { metalness: 1, roughness: 0.12 });
  const CW = 2.5, CH = 3.6, card = new THREE.Group(); scene.add(card);
  const m = (g, mat, x, y, z) => { const o = new THREE.Mesh(g, mat); o.position.set(x, y, z); card.add(o); return o; };
  m(new RoundedBoxGeometry(CW, CH, 0.07, 6, 0.034), phys('#ffffff', { roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 }), 0, 0, 0);
  const sh = new THREE.Shape(), r = 0.13, w = CW / 2 - 0.03, h = CH / 2 - 0.03; sh.moveTo(-w + r, -h).lineTo(w - r, -h).quadraticCurveTo(w, -h, w, -h + r).lineTo(w, h - r).quadraticCurveTo(w, h, w - r, h).lineTo(-w + r, h).quadraticCurveTo(-w, h, -w, h - r).lineTo(-w, -h + r).quadraticCurveTo(-w, -h, -w + r, -h);
  const face = new THREE.ShapeGeometry(sh, 8), uv = face.attributes.uv, ps = face.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (ps.getX(i) + w) / (2 * w), (ps.getY(i) + h) / (2 * h));
  const glossy = phys('#ffffff', { map: front, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.04, iridescence: 0.35, iridescenceIOR: 1.4 });
  m(face, glossy, 0, 0, 0.037); m(face, glossy, 0, 0, -0.037).rotation.y = Math.PI;
  m(new RoundedBoxGeometry(0.62, 0.13, 0.09, 3, 0.04), phys('#16130f', { roughness: 0.5 }), 0, CH / 2 - 0.13, 0); m(new THREE.TorusGeometry(0.15, 0.032, 14, 36), chrome, 0, CH / 2 + 0.06, 0); m(new THREE.CylinderGeometry(0.085, 0.085, 0.26, 24), chrome, 0, CH / 2 + 0.33, 0); m(new RoundedBoxGeometry(0.56, 0.16, 0.12, 3, 0.03), chrome, 0, CH / 2 + 0.52, 0);

  const N = 9, TOP = 4.4, LEN = 0.36, UP = 0.72, pts = Array.from({ length: N }, (_, i) => ({ x: 0, y: TOP - i * LEN * UP, z: 0, px: 0, py: TOP - i * LEN * UP, pz: 0 })), HANG = CH / 2 + 0.58, c = { x: 0, y: TOP - (N - 1) * LEN * UP - HANG, z: 0, px: -0.007, py: TOP - (N - 1) * LEN * UP - HANG, pz: 0 }; // cae un poco y queda meciéndose de lado a lado
  const rg = new THREE.PlaneGeometry(1, 1, 1, 40), strap = new THREE.Mesh(rg, phys('#ffffff', { map: strapTex, roughness: 0.75, side: THREE.DoubleSide })); strap.frustumCulled = false; scene.add(strap); strapTex.repeat.set(1, 0.72);
  const key = new THREE.DirectionalLight('#fff4e2', 2.2); key.position.set(-3, 5, 7); scene.add(key);
  let yaw = 0.22, vy = 0, grab = null; const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), v = new THREE.Vector3();
  const at = (e) => { const b = canvas.getBoundingClientRect(); v2.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); ray.setFromCamera(v2, camera); const k = -ray.ray.origin.z / ray.ray.direction.z; return v.copy(ray.ray.origin).addScaledVector(ray.ray.direction, k); };
  canvas.addEventListener('pointerdown', (e) => { const q = at(e); if (!ray.intersectObject(card, true).length) return; grab = { dx: c.x - q.x, dy: c.y - q.y, tx: c.x, ty: c.y }; canvas.setPointerCapture(e.pointerId); canvas.classList.add('grab'); });
  canvas.addEventListener('pointermove', (e) => { if (!grab) return; const q = at(e); grab.tx = Math.max(lim.x0, Math.min(lim.x1, q.x + grab.dx)); grab.ty = Math.max(lim.y0, Math.min(lim.y1, q.y + grab.dy)); });
  const free = () => { grab = null; canvas.classList.remove('grab'); }; canvas.addEventListener('pointerup', free); canvas.addEventListener('pointercancel', free);
  const link = (a, b, len, wa, wb) => { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-4, k = (d - len) / d / (wa + wb); a.x += dx * k * wa; a.y += dy * k * wa; a.z += dz * k * wa; b.x -= dx * k * wb; b.y -= dy * k * wb; b.z -= dz * k * wb; };
  const lim = { x0: -9, x1: 9, y0: -9, y1: 9 };
  // El lienzo llega hasta el borde izquierdo de la pantalla; el carnet sigue colgando del centro de su espacio
  const reach = () => { if (innerWidth <= 860) { canvas.style.width = canvas.style.marginLeft = ''; return 0; } const b = root.getBoundingClientRect(), l = Math.max(0, b.left); canvas.style.marginLeft = `${-l}px`; canvas.style.width = `${l + b.width * 1.5}px`; return l + b.width / 2; };
  st.onResize = (W, H) => {
    const big = innerWidth > 860, mid = big ? reach() : (reach(), W / 2); camera.position.z = !big && W / H < 0.62 ? 15.5 : 13;
    if (big) camera.setViewOffset(W, H, W / 2 - mid, 0, W, H); else camera.clearViewOffset();
    // Tope al jalarlo: la tarjeta completa se queda siempre dentro de lo que se ve
    const u = (2 * camera.position.z * Math.tan(13 * Math.PI / 180)) / H; Object.assign(lim, { x0: Math.min(-0.3, -mid * u + 1.75), x1: Math.max(0.3, (W - mid) * u - 1.75), y0: -H * u / 2 + 1.95, y1: H * u / 2 - 1.2 });
  };
  // Aire suave todo el tiempo; al bajar la página o pasarle el mouse por encima recibe un empujón
  const wind = 0.00005, push = (d) => { if (!grab && !calm) c.px = c.x - Math.max(-0.014, Math.min(0.014, c.x - c.px + d)); };
  let sy = scrollY; addEventListener('scroll', () => { const d = scrollY - sy; sy = scrollY; push(Math.max(-0.003, Math.min(0.003, d * 0.00004))); }, { passive: true });
  canvas.addEventListener('pointermove', (e) => { if (grab || e.pointerType !== 'mouse') return; at(e); if (ray.intersectObject(card, true).length) push(e.movementX * 0.00016); });
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: N }, () => new THREE.Vector3())), A = new THREE.Vector3(), T = new THREE.Vector3(); let acc = 0;
  function step(t) {
    const G = -24 / 14400, D = 0.9952;
    for (const q of [...pts.slice(1), c]) { const vx = (q.x - q.px) * D, wy = (q.y - q.py) * D, vz = (q.z - q.pz) * D; q.px = q.x; q.py = q.y; q.pz = q.z; q.x += vx; q.y += wy + G; q.z += vz; }
    if (!grab) { c.x += Math.sin(t * 1.65) * (0.7 + 0.3 * Math.sin(t * 0.21)) * wind; c.z += Math.sin(t * 1.1 + 1) * wind * 0.5; } if (grab) { c.x += (grab.tx - c.x) * 0.16; c.y += (grab.ty - c.y) * 0.16; }
    for (let k = 0; k < 14; k++) { for (let i = 0; i < N - 1; i++) link(pts[i], pts[i + 1], LEN, i ? 1 : 0, 1); link(pts[N - 1], c, HANG, 1, 0.12); }
    if (c.x < lim.x0) { c.x = lim.x0; c.px = Math.max(c.px, c.x); } else if (c.x > lim.x1) { c.x = lim.x1; c.px = Math.min(c.px, c.x); }
    vy += -yaw * 0.0011 + (c.x - c.px) * 0.018; vy *= 0.988; yaw = Math.max(-1.05, Math.min(1.05, yaw + vy));
  }
  st.frame = (dt, t) => {
    if (calm) { pts.forEach((q, i) => { q.x = 0; q.y = TOP - i * LEN; }); c.x = 0; yaw = 0.12; } else { acc = Math.min(acc + dt, 0.05); while (acc > 1 / 120) { step(t); acc -= 1 / 120; } }
    const e = pts[N - 1]; card.position.set(c.x, c.y, c.z); card.rotation.set(Math.max(-0.6, Math.min(0.6, (c.z - e.z) * 0.3)), yaw + Math.sin(t * 0.75) * 0.2, -Math.atan2(e.x - c.x, e.y - c.y), 'ZYX');
    pts.forEach((q, i) => curve.points[i].set(q.x, q.y, q.z)); const p = rg.attributes.position;
    for (let i = 0; i <= 40; i++) { curve.getPoint(i / 40, A); curve.getTangent(i / 40, T); const tw = yaw * (i / 40), nx = -T.y, ny = T.x, l = Math.hypot(nx, ny) || 1, s = 0.21; p.setXYZ(i * 2, A.x - (nx / l) * s * Math.cos(tw), A.y - (ny / l) * s, A.z + Math.sin(tw) * s); p.setXYZ(i * 2 + 1, A.x + (nx / l) * s * Math.cos(tw), A.y + (ny / l) * s, A.z - Math.sin(tw) * s); }
    p.needsUpdate = true; rg.computeVertexNormals();
  };
  await st.start();
}
