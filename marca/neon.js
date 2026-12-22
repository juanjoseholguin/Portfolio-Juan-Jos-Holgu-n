// Cierre: letrero de neón sobre ladrillo. Tubos de vidrio que encienden al llegar y se apagan con un toque.
import * as THREE from 'three';
import { createStage, canvasTex, calm } from './stage.js';

// Letras de una sola línea, como las dobla un taller de neón. x-height = 1
const C = 0.552, ring = (x, r = 0.5) => (p) => { p.moveTo(x + 2 * r, r); p.bezierCurveTo(x + 2 * r, r + r * C, x + r + r * C, 2 * r, x + r, 2 * r); p.bezierCurveTo(x + r - r * C, 2 * r, x, r + r * C, x, r); p.bezierCurveTo(x, r - r * C, x + r - r * C, 0, x + r, 0); p.bezierCurveTo(x + r + r * C, 0, x + 2 * r, r - r * C, x + 2 * r, r); };
const line = (x, a, b) => (p) => { p.moveTo(x, a); p.lineTo(x, b); };
const arch = (x) => (p) => { p.moveTo(x, 0); p.lineTo(x, 0.52); p.bezierCurveTo(x, 0.84, x + 0.18, 1, x + 0.43, 1); p.bezierCurveTo(x + 0.7, 1, x + 0.86, 0.82, x + 0.86, 0.52); p.lineTo(x + 0.86, 0); };
const cup = (x) => (p) => { p.moveTo(x, 1); p.lineTo(x, 0.48); p.bezierCurveTo(x, 0.16, x + 0.18, 0, x + 0.43, 0); p.bezierCurveTo(x + 0.7, 0, x + 0.86, 0.18, x + 0.86, 0.48); p.lineTo(x + 0.86, 1); };
const hook = (x) => (p) => { p.moveTo(x, 1); p.lineTo(x, -0.16); p.bezierCurveTo(x, -0.48, x - 0.2, -0.64, x - 0.5, -0.64); p.bezierCurveTo(x - 0.72, -0.64, x - 0.88, -0.54, x - 0.94, -0.4); };
const star = (cx, cy, R, r, n) => (p) => { for (let i = 0; i <= n * 2; i++) { const a = Math.PI / 2 + (i * Math.PI) / n, q = i % 2 ? r : R; p[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q, cy + Math.sin(a) * q); } };
const NAME = [line(0, 1.7, 0), arch(0.13), ring(1.3), line(2.62, 1.7, 0), ring(2.94), hook(4.07), cup(4.4), line(5.6, 1, 0), arch(5.94)];
const STAR = [star(5.6, 1.5, 0.27, 0.12, 6)], W = 6.8, X0 = W / 2, Y0 = 0.52;

export async function createNeon(canvas) {
  const small = innerWidth < 860;
  const st = createStage(canvas, { fov: 24, dpr: 1.5, exposure: 1.1, strips: [['#5a4bd0', 0, 14, 8, 26, 6, 1.4], ['#ff3db8', -12, 0, 10, 4, 10, 1], ['#2f6bff', 14, 2, 8, 4, 12, 1.2]] });
  const { scene, camera } = st;

  // Muro de ladrillo: color y relieve se hornean una vez
  const TW = 1024, TH = 1024, rows = 16, cols = 6, bw = TW / cols, bh = TH / rows, hgt = new Float32Array(TW * TH), cell = [];
  for (let i = 0; i < rows * cols; i++) cell.push([Math.random(), Math.random() - 0.5, Math.random() - 0.5, Math.random()]);
  const col = canvasTex(TW, TH, (x) => {
    const im = x.createImageData(TW, TH);
    for (let v = 0; v < TH; v++) for (let u = 0; u < TW; u++) {
      const row = Math.floor(v / bh), off = row % 2 ? bw / 2 : 0, cu = Math.floor((u + off) / bw) % cols, c = cell[row * cols + cu], a = (u + off) % bw, b = v % bh;
      const wob = Math.sin(u * 0.21 + c[0] * 40) * 1.1 + Math.sin(v * 0.33 + c[3] * 30) * 1.1, e = Math.min(a, bw - a, b, bh - b) - 4.5 + wob, k = Math.min(1, Math.max(0, e / 4)), g = Math.random();
      hgt[v * TW + u] = k * (1 + c[1] * 0.35 + (a / bw - 0.5) * c[2] * 0.5) + (g - 0.5) * (k ? 0.16 : 0.3) - (g > 0.992 ? 0.5 : 0);
      const s = 0.72 + c[0] * 0.5 + (g - 0.5) * 0.14, i = (v * TW + u) * 4, mix = (p, q) => q + (p - q) * k;
      im.data[i] = mix(128 * s, 84 + g * 16); im.data[i + 1] = mix((62 + c[3] * 16) * s, 78 + g * 16); im.data[i + 2] = mix((54 + c[3] * 12) * s, 82 + g * 16); im.data[i + 3] = 255;
    }
    x.putImageData(im, 0, 0);
  });
  const nor = canvasTex(TW, TH, (x) => {
    const im = x.createImageData(TW, TH), at = (u, v) => hgt[((v + TH) % TH) * TW + ((u + TW) % TW)];
    for (let v = 0; v < TH; v++) for (let u = 0; u < TW; u++) { const dx = (at(u + 1, v) - at(u - 1, v)) * 1.5, dy = (at(u, v + 1) - at(u, v - 1)) * 1.5, l = Math.hypot(dx, dy, 1), i = (v * TW + u) * 4; im.data[i] = (-dx / l * 0.5 + 0.5) * 255; im.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; im.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[i + 3] = 255; }
    x.putImageData(im, 0, 0);
  }, false);
  for (const t of [col, nor]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 3); }
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(20, 12), new THREE.MeshStandardMaterial({ map: col, normalMap: nor, normalScale: new THREE.Vector2(1.1, 1.1), roughness: 0.62, envMapIntensity: 0.7 })); wall.receiveShadow = true; scene.add(wall);

  // Tubos, soportes y terminales
  const sign = new THREE.Group(); scene.add(sign);
  const glass = { pink: new THREE.MeshBasicMaterial({ toneMapped: false }), green: new THREE.MeshBasicMaterial({ toneMapped: false }) };
  const ON = { pink: [new THREE.Color('#ffd3ea'), new THREE.Color('#ff2f9e')], green: [new THREE.Color('#e4ffe9'), new THREE.Color('#1fff70')] }, OFF = new THREE.Color('#8d8595');
  // El centro del tubo se ve casi blanco y el borde toma el color del gas
  for (const k of ['pink', 'green']) glass[k].onBeforeCompile = (s) => { s.uniforms.uEdge = { value: ON[k][1] }; s.uniforms.uOn = glass[k].userData.on = { value: 0 }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNn = normalize(normalMatrix * normal);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vNn; uniform vec3 uEdge; uniform float uOn;').replace('#include <opaque_fragment>', 'float fz = pow(1. - abs(vNn.z), .8); outgoingLight = mix(mix(vec3(.42,.4,.46), vec3(.12,.11,.15), fz) + pow(max(vNn.y * .8 + vNn.z * .4, 0.), 14.) * .5, mix(diffuseColor.rgb, uEdge, fz), uOn);\n#include <opaque_fragment>'); };
  const chrome = new THREE.MeshStandardMaterial({ color: '#c8c8d0', metalness: 1, roughness: 0.25 }), cap = new THREE.MeshStandardMaterial({ color: '#0c0c10', roughness: 0.5 });
  const put = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; sign.add(o); return o; };
  const Z = 0.34, R = 0.05, capG = new THREE.CapsuleGeometry(0.066, 0.1, 6, 14), post = new THREE.CylinderGeometry(0.02, 0.02, Z, 10).rotateX(Math.PI / 2), clip = new THREE.TorusGeometry(0.068, 0.014, 8, 20);
  const build = (list, mat) => list.forEach((draw) => {
    const p = new THREE.Path(); draw(p); const closed = draw === NAME[2] || draw === NAME[4] || mat === glass.green, sharp = mat === glass.green;
    const pts = (sharp ? p.getPoints() : p.getSpacedPoints(48)).map((v) => new THREE.Vector3(v.x - X0, v.y - Y0, Z)); if (closed) pts.pop();
    const c = new THREE.CatmullRomCurve3(pts, closed, sharp ? 'catmullrom' : 'centripetal', 0.12), t = put(new THREE.TubeGeometry(c, sharp ? 96 : 110, sharp ? 0.03 : R, 12, closed), mat, 0, 0, 0);
    t.castShadow = false;
    if (!closed) for (const u of [0, 1]) { const q = c.getPointAt(u), d = c.getTangentAt(u), e = put(capG, cap, q.x, q.y, q.z); e.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); }
    for (const u of sharp ? [0.25] : closed ? [0.25, 0.75] : [0.3, 0.72]) { const q = c.getPointAt(u); put(post, chrome, q.x, q.y, Z / 2); const k = put(clip, chrome, q.x, q.y, Z); k.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), c.getTangentAt(u)); }
  });
  build(NAME, glass.pink); build(STAR, glass.green);

  // Resplandor: el mismo trazo desenfocado, sumado sobre el muro
  const GW = 1024, GH = 512, sc = GW / 10.4;
  const halo = (list, color, blurs) => canvasTex(GW, GH, (x) => {
    x.fillStyle = '#000'; x.fillRect(0, 0, GW, GH); x.globalCompositeOperation = 'lighter'; x.lineCap = x.lineJoin = 'round';
    for (const [b, w, a] of blurs) { x.save(); x.globalAlpha = a; x.shadowColor = color; x.shadowBlur = b; x.shadowOffsetX = GW * 2; x.strokeStyle = '#fff'; x.lineWidth = w; x.translate(-GW * 2 + GW / 2 - X0 * sc, GH / 2 + Y0 * sc); x.scale(sc, -sc); x.lineWidth = w / sc; for (const d of list) { const p = new THREE.Path(); d(p); x.beginPath(); p.getPoints(24).forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](q.x, q.y)); x.stroke(); } x.restore(); }
  });
  const glow = (tex, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 5.2), new THREE.MeshBasicMaterial({ map: tex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 })); m.position.z = z; scene.add(m); return m; };
  const gP = [glow(halo(NAME, '#ff2f9e', [[110, 26, 0.7], [46, 14, 0.7]]), 0.05), glow(halo(NAME, '#ff57b2', [[26, 9, 0.65]]), Z + 0.07)], gG = [glow(halo(STAR, '#1fff70', [[90, 18, 0.9], [26, 8, 0.8]]), 0.06)];

  const lamps = [[-2.5, 0.1, '#ff2f9e', 9], [-0.3, 0.1, '#ff2f9e', 9], [2.1, 0, '#ff2f9e', 9]].map(([x, y, c, k]) => { const l = new THREE.PointLight(c, 0, 7, 1.7); l.position.set(x, y, 0.75); l.userData.k = k; scene.add(l); return l; });
  const lg = new THREE.PointLight('#1fff70', 0, 3, 1.8); lg.position.set(5.6 - X0, 1.5 - Y0, 0.6); scene.add(lg);
  const moon = new THREE.DirectionalLight('#7f8cff', 0.75); moon.position.set(-3, 5, 4); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); Object.assign(moon.shadow.camera, { left: -4.5, right: 4.5, top: 2.5, bottom: -2.5, near: 1, far: 12 }); scene.add(moon);

  // Encendido con parpadeo, zumbido leve y apagado al tocar
  let want = 0, age = 0, t0 = -1, mx = 0, my = 0;
  const seq = [[0, 0], [0.12, 0.8], [0.18, 0.1], [0.42, 0.05], [0.47, 0.9], [0.54, 0.25], [0.9, 0.2], [0.96, 1]], level = (t) => { let v = 0; for (const [a, b] of seq) if (t >= a) v = b; return v; };
  st.onResize = (w, h) => { const a = w / h, half = Math.tan(12 * Math.PI / 180); camera.position.z = Math.max((W + (small ? 1.3 : 2.2)) / 2 / (half * a), 3.3 / 2 / half); };
  st.frame = (dt, t) => {
    if (t0 < 0) t0 = t; age = t - t0; const a = calm ? want : want ? level(age) : Math.max(0, 1 - age * 7), b = calm ? want : want ? level(age - 0.55) : a, hum = calm ? 1 : 1 - 0.035 * Math.sin(t * 47) - 0.03 * Math.sin(t * 13.7);
    for (const [k, v] of [['pink', a * hum], ['green', b * hum]]) { glass[k].color.copy(ON[k][0]); if (glass[k].userData.on) glass[k].userData.on.value = v; }
    gP[0].material.opacity = a * hum * 0.62; gP[1].material.opacity = a * hum * 0.75; gG[0].material.opacity = b * hum * 0.8;
    lamps.forEach((l) => { l.intensity = l.userData.k * a * hum; }); lg.intensity = 3.5 * b * hum;
    camera.position.x += (mx * 0.75 - camera.position.x) * 0.06; camera.position.y += (my * 0.35 - camera.position.y) * 0.06; camera.lookAt(0, 0, 0);
  };
  const flip = (v) => { want = v; t0 = -1; canvas.setAttribute('aria-pressed', String(!!v)); st.redraw(); };
  canvas.addEventListener('click', () => flip(want ? 0 : 1)); canvas.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(want ? 0 : 1); } });
  addEventListener('pointermove', (e) => { mx = (e.clientX / innerWidth) * 2 - 1; my = 1 - (e.clientY / innerHeight) * 2; }, { passive: true });
  await st.start();
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); flip(1); } }, { threshold: 0.45 }).observe(canvas);
}
