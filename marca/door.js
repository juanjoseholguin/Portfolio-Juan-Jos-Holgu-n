// Caso Open Door: una puerta de fachada que se abre con el scroll y deja ver el resultado
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createStage, canvasTex, calm, lite } from './stage.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), seg = (p, a, b) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };

export async function createDoor(root) {
  const canvas = root.querySelector('canvas'), steps = [...root.querySelectorAll('.od-step')], small = innerWidth < 860;
  const st = createStage(canvas, { fov: 34, dpr: small ? 1.6 : 1.3, exposure: 1.05, strips: [['#cfe4ff', 0, 20, 6, 30, 16, 1.6], ['#fff0d2', -14, 10, 10, 10, 12, 5], ['#ffb27a', 0, -8, 10, 30, 8, 0.8], ['#ffffff', 10, 6, 12, 3, 12, 3]] });
  const { scene, camera, renderer } = st;
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, ...o }), phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, ...o });
  const add = (geo, mat, x, y, z, parent = scene) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  // Relieve de estuco: mapa de normales que se repite sin costura
  const stucco = (n, count, amp) => {
    const H = new Float32Array(n * n);
    for (let i = 0; i < count; i++) { const cx = Math.random() * n, cy = Math.random() * n, r = 7 + Math.random() ** 2 * 40, a = (Math.random() - 0.5) * amp * Math.sqrt(r); for (let y = -r | 0; y <= r; y++) for (let x = -r | 0; x <= r; x++) { const d = (x * x + y * y) / (r * r); if (d < 1) H[((Math.floor(cy) + y + n) % n) * n + ((Math.floor(cx) + x + n) % n)] += a * (1 - d) * (1 - d); } }
    const t = canvasTex(n, n, (x) => { const im = x.createImageData(n, n); for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) { const dx = H[v * n + (u + 1) % n] - H[v * n + (u + n - 1) % n], dy = H[(v + 1) % n * n + u] - H[(v + n - 1) % n * n + u], l = Math.hypot(dx, dy, 1), k = (v * n + u) * 4; im.data[k] = (-dx / l * 0.5 + 0.5) * 255; im.data[k + 1] = (dy / l * 0.5 + 0.5) * 255; im.data[k + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[k + 3] = 255; } x.putImageData(im, 0, 0); }, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  };

  // Fachada de estuco con el hueco de la puerta
  const plaster = stucco(512, small ? 1400 : 2400, 0.16); plaster.repeat.set(0.4, 0.4);
  const tint = canvasTex(512, 512, (x, W) => { x.fillStyle = '#e8562b'; x.fillRect(0, 0, W, W); for (let i = 0; i < 260; i++) { const r = 20 + Math.random() * 90, a = Math.random() * W, b = Math.random() * W, g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, Math.random() > 0.5 ? 'rgba(255,150,96,.10)' : 'rgba(140,34,10,.10)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; for (const [p, q] of [[0, 0], [W, 0], [0, W], [W, W]]) { x.save(); x.translate(a < W / 2 ? p : -p, b < W / 2 ? q : -q); x.fillRect(a - r, b - r, r * 2, r * 2); x.restore(); } } }); tint.wrapS = tint.wrapT = THREE.RepeatWrapping; tint.repeat.set(0.2, 0.2);
  const DW = 1.16, DH = 2.36, sh = new THREE.Shape([[-9, -0.2], [9, -0.2], [9, 7], [-9, 7]].map((p) => new THREE.Vector2(...p))); sh.holes.push(new THREE.Path([[-DW / 2, 0], [DW / 2, 0], [DW / 2, DH], [-DW / 2, DH]].map((p) => new THREE.Vector2(...p))));
  const wall = add(new THREE.ExtrudeGeometry(sh, { depth: 0.34, bevelEnabled: false }), std('#ffffff', { map: tint, roughness: 0.92, normalMap: plaster, normalScale: new THREE.Vector2(2.2, 2.2) }), 0, 0, -0.34);
  // Zócalo y marco
  const low = plaster.clone(); low.repeat.set(3.2, 0.25); low.needsUpdate = true;
  const base = std('#7d1f10', { roughness: 0.8, normalMap: low, normalScale: new THREE.Vector2(1.2, 1.2) }); for (const s of [-1, 1]) add(new THREE.BoxGeometry(8, 0.62, 0.05), base, s * (4 + DW / 2 + 0.13), 0.31, 0.015);
  const cream = phys('#f4ead6', { roughness: 0.4, clearcoat: 0.4, clearcoatRoughness: 0.3 });
  for (const s of [-1, 1]) { add(new RoundedBoxGeometry(0.15, DH + 0.12, 0.12, 3, 0.02), cream, s * (DW / 2 + 0.06), DH / 2 + 0.03, 0.03); add(new RoundedBoxGeometry(0.045, DH, 0.3, 3, 0.01), cream, s * (DW / 2 - 0.018), DH / 2, -0.13); }
  add(new RoundedBoxGeometry(DW + 0.42, 0.16, 0.16, 3, 0.02), cream, 0, DH + 0.08, 0.05); add(new RoundedBoxGeometry(DW + 0.56, 0.05, 0.22, 3, 0.02), cream, 0, DH + 0.18, 0.07); add(new RoundedBoxGeometry(DW, 0.045, 0.3, 3, 0.01), cream, 0, DH - 0.018, -0.13);

  // Baldosa hidráulica y escalón
  const tile = canvasTex(512, 512, (x, W) => { const c = W / 2; x.fillStyle = '#efe5d0'; x.fillRect(0, 0, W, W); x.fillStyle = '#2347c8'; for (const [a, b] of [[0, 0], [W, 0], [0, W], [W, W]]) { x.beginPath(); x.arc(a, b, 150, 0, 7); x.fill(); } x.fillStyle = '#e8b13a'; for (const [a, b] of [[0, 0], [W, 0], [0, W], [W, W]]) { x.beginPath(); x.arc(a, b, 74, 0, 7); x.fill(); } x.fillStyle = '#c8401d'; for (let i = 0; i < 4; i++) { x.save(); x.translate(c, c); x.rotate((i * Math.PI) / 2); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(70, -80, 0, -170); x.quadraticCurveTo(-70, -80, 0, 0); x.fill(); x.restore(); } x.fillStyle = '#efe5d0'; x.beginPath(); x.arc(c, c, 24, 0, 7); x.fill(); x.strokeStyle = '#8d8069'; x.lineWidth = 5; x.strokeRect(0, 0, W, W); for (let i = 0; i < 2500; i++) { x.fillStyle = `rgba(60,40,20,${Math.random() * 0.1})`; x.fillRect(Math.random() * W, Math.random() * W, 1 + Math.random() * 5, 1 + Math.random() * 3); } }); tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(30, 14);
  add(new THREE.PlaneGeometry(15, 7).rotateX(-Math.PI / 2), phys('#ffffff', { map: tile, roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.25 }), 0, -0.14, 3.4);
  add(new RoundedBoxGeometry(DW + 0.7, 0.16, 0.6, 3, 0.02), std('#c9bba2', { roughness: 0.75, normalMap: plaster, normalScale: new THREE.Vector2(1.4, 1.4) }), 0, -0.08, 0.2);

  // Puerta azul con tableros, pomo de latón y placa
  const hinge = new THREE.Group(); hinge.position.set(-DW / 2 + 0.03, 0.01, -0.2); scene.add(hinge);
  const grain = canvasTex(512, 1024, (x, W, H) => { x.fillStyle = '#808080'; x.fillRect(0, 0, W, H); for (let i = 0; i < 1500; i++) { x.strokeStyle = Math.random() > 0.5 ? 'rgba(255,255,255,.13)' : 'rgba(0,0,0,.15)'; x.lineWidth = 0.5 + Math.random() * 1.6; const u = Math.random() * W, v = Math.random() * H; x.beginPath(); x.moveTo(u, v); x.lineTo(u + Math.random() * 6 - 3, v + 60 + Math.random() * 260); x.stroke(); } }, false);
  const paint = phys('#1a3fd0', { roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.18, bumpMap: grain, bumpScale: 0.7 }), deep = phys('#102b98', { roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.3 });
  const W = DW - 0.06, H = DH - 0.05, leaf = new THREE.Group(); leaf.position.set(W / 2, H / 2, 0); hinge.add(leaf);
  add(new RoundedBoxGeometry(W, H, 0.06, 3, 0.012), paint, 0, 0, 0, leaf);
  for (const [x, y, w, h] of [[-0.255, 0.62, 0.37, 0.86], [0.255, 0.62, 0.37, 0.86], [-0.255, -0.62, 0.37, 0.74], [0.255, -0.62, 0.37, 0.74]]) for (const z of [1, -1]) { add(new THREE.BoxGeometry(w + 0.05, h + 0.05, 0.004), deep, x, y, z * 0.031, leaf); add(new RoundedBoxGeometry(w - 0.02, h - 0.02, 0.04, 4, 0.018), paint, x, y, z * 0.032, leaf); }
  const brass = phys('#f0b94e', { roughness: 0.3, metalness: 0.88 }), knob = new THREE.Group(); knob.position.set(W / 2 - 0.09, -0.1, 0.03); leaf.add(knob);
  add(new RoundedBoxGeometry(0.075, 0.3, 0.012, 3, 0.006), brass, W / 2 - 0.09, -0.14, 0.036, leaf);
  add(new THREE.LatheGeometry([[0, 0.12], [0.03, 0.118], [0.047, 0.1], [0.05, 0.082], [0.04, 0.064], [0.018, 0.05], [0.015, 0.012], [0.034, 0.006], [0.036, 0]].map((v) => new THREE.Vector2(...v)), 40).rotateX(Math.PI / 2), brass, 0, 0, 0.01, knob); add(new THREE.BoxGeometry(0.008, 0.03, 0.004), std('#3a2508'), 0, 0, 0.129, knob);
  add(new THREE.CylinderGeometry(0.016, 0.016, 0.006, 24).rotateX(Math.PI / 2), std('#2a1a06', { roughness: 0.6 }), W / 2 - 0.09, -0.23, 0.044, leaf);
  await document.fonts?.ready;
  const plq = canvasTex(512, 200, (x, a, b) => { x.fillStyle = '#e3b155'; x.fillRect(0, 0, a, b); x.fillStyle = '#2a1a06'; x.textAlign = 'center'; x.font = 'italic 400 118px "Instrument Serif", serif'; x.fillText('Open Door', a / 2, 134); x.lineWidth = 5; x.strokeStyle = '#2a1a06'; x.strokeRect(14, 14, a - 28, b - 28); });
  add(new RoundedBoxGeometry(0.36, 0.14, 0.012, 2, 0.005), brass, 0, 0.115, 0.038, leaf); add(new THREE.PlaneGeometry(0.34, 0.124), phys('#fff', { map: plq, roughness: 0.3, metalness: 0.75 }), 0, 0.115, 0.0455, leaf);

  // Matera con hojas largas
  const pot = new THREE.Group(); pot.position.set(1.42, -0.14, 0.62); scene.add(pot);
  add(new THREE.LatheGeometry([[0, 0], [0.2, 0], [0.22, 0.02], [0.3, 0.42], [0.335, 0.43], [0.34, 0.5], [0.3, 0.505], [0.28, 0.45], [0, 0.44]].map((v) => new THREE.Vector2(...v)), 48), std('#efe4cf', { roughness: 0.75, normalMap: plaster, normalScale: new THREE.Vector2(0.8, 0.8) }), 0, 0, 0, pot);
  function blade(len, wid, bend) { const g = new THREE.PlaneGeometry(wid, len, 4, 18), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const t = a.getY(i) / len + 0.5, u = a.getX(i) / (wid / 2), w = Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.1)) ** 0.8; const ang = t * bend; a.setXYZ(i, (a.getX(i)) * w, (Math.sin(ang) / bend) * len, ((1 - Math.cos(ang)) / bend) * len - Math.abs(u) * wid * 0.16 * w + 0.02); } g.computeVertexNormals(); return g; }
  const green = [phys('#2f7a3c', { roughness: 0.42, side: THREE.DoubleSide, clearcoat: 0.3 }), phys('#1f5a30', { roughness: 0.45, side: THREE.DoubleSide, clearcoat: 0.3 }), phys('#5d9a3e', { roughness: 0.45, side: THREE.DoubleSide, clearcoat: 0.3 })], leaves = [];
  for (let i = 0; i < 26; i++) { const l = add(blade(0.8 + Math.random() * 0.75, 0.13 + Math.random() * 0.06, 0.5 + Math.random() * 1.1), green[i % 3], 0, 0.42, 0, pot); l.rotation.y = i * 2.4; leaves.push([l, i * 1.7]); }
  // Follaje fuera de cuadro: solo su sombra cae en la pared
  for (let i = 0; i < 15; i++) { const g = add(blade(1.5, 0.17, 0.6), green[1], -3.6 + Math.random() * 0.4, 4.1 + Math.random() * 0.3, 2.5); g.rotation.set(0.3, 0, -1.9 - i * 0.17); g.material = green[1]; }

  // Interior: cuarto tibio con la app al fondo
  const room = new THREE.Mesh(new THREE.BoxGeometry(6, 4.2, 5), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 v; void main(){ float d = length(v.xy * vec2(.7, .8)); vec3 c = mix(vec3(1., .93, .78), vec3(.98, .7, .38), smoothstep(.2, 2.6, d)); if (v.z > -2.49) c = mix(vec3(.93, .66, .38), vec3(1., .86, .62), smoothstep(2.5, -2.5, v.z)); if (v.y < -2.09) c *= vec3(.8, .66, .5); gl_FragColor = vec4(c * 1.02, 1.);
    #include <colorspace_fragment>
  }` })); room.position.set(0, 2.02, -2.84); scene.add(room);
  const app = new THREE.Group(); app.position.set(0.75, 1.3, -3.4); scene.add(app);
  const cover = new THREE.TextureLoader().load('/covers/259286577.webp', () => st.redraw()); cover.colorSpace = THREE.SRGBColorSpace; cover.anisotropy = 8;
  const AW = 2.05, AH = AW * 0.782; add(new RoundedBoxGeometry(AW + 0.1, AH + 0.1, 0.07, 5, 0.03), phys('#16130f', { roughness: 0.2, clearcoat: 1 }), 0, 0, 0, app); add(new THREE.PlaneGeometry(AW, AH), new THREE.MeshBasicMaterial({ map: cover, toneMapped: false }), 0, 0, 0.037, app);
  const floorIn = add(new THREE.PlaneGeometry(6, 5).rotateX(-Math.PI / 2), phys('#d99c5c', { roughness: 0.3, clearcoat: 0.6 }), 0, 0.005, -2.84); floorIn.castShadow = false;

  const sun = new THREE.DirectionalLight('#ffe7c4', 4.2); sun.position.set(-5.2, 6.6, 6); sun.target.position.set(0, 1.1, 0); sun.castShadow = true; sun.shadow.mapSize.set(small || lite ? 1024 : 2048, small || lite ? 1024 : 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3; Object.assign(sun.shadow.camera, { left: -4.2, right: 4.2, top: 3.6, bottom: -3.2, near: 1, far: 18 }); scene.add(sun, sun.target);
  const spill = new THREE.PointLight('#ffc070', 0, 7, 1.6); spill.position.set(0.1, 1.3, -0.9); scene.add(spill);

  let hit = 0, p = 0, open = -1, portrait = false; const look = new THREE.Vector3();
  st.onResize = (w, h) => { portrait = w / h < 0.95; };
  st.frame = (dt, t) => {
    const turn = seg(p, 0.12, 0.22), o = seg(p, 0.2, 0.6), walk = seg(p, 0.42, 0.86);
    knob.rotation.z = -turn * 0.9 * (1 - seg(p, 0.3, 0.45)); hinge.rotation.y = o * 2.25 + (o < 0.01 ? hit * 0.035 * Math.abs(Math.sin(hit * 22)) : 0); hit = Math.max(0, hit - dt * 3.4); spill.intensity = 14 * o;
    if (Math.abs(o - open) > 0.0005) { open = o; renderer.shadowMap.needsUpdate = true; }
    if (portrait) {
      camera.position.set(0.25 * (1 - walk), 1.75 - walk * 0.4, 8.7 - 7.9 * walk); look.set(0.12 * (1 - walk), 1.92 - walk * 0.2, -3 * walk); app.scale.setScalar(0.72); app.position.x = 0;
    } else {
      camera.position.set(-0.35 * (1 - walk), 1.42 - walk * 0.1, 5.5 - 5.5 * walk); look.set(-0.92 * (1 - walk) + 0.1 * walk, 1.22 + walk * 0.08, -3 * walk); app.scale.setScalar(1); app.position.x = 0.75;
    }
    camera.lookAt(look);
    app.position.y = 1.3 + Math.sin(t * 1.1) * 0.02; app.position.z = portrait ? -4.7 : -3.5; app.rotation.y = -0.16 + Math.sin(t * 0.7) * 0.04;
    leaves.forEach(([l, ph]) => { l.rotation.z = Math.sin(t * 0.9 + ph) * 0.025; });
  };
  const now = (v) => { p = v; const k = v < 0.34 ? 0 : v < 0.7 ? 1 : 2; steps.forEach((s, i) => s.classList.toggle('on', i === k)); root.classList.toggle('inside', v > 0.66); if (calm) st.redraw(); };
  let was = -1; let y0 = 0, tall = 1; const place = () => { const b = root.getBoundingClientRect(); y0 = b.top + scrollY; tall = b.height - innerHeight; }; // se mide solo cuando cambia la página, no en cada scroll
  const pull = () => { const v = calm ? 0.95 : clamp((scrollY - y0) / tall); if (v !== was) now(was = v); };
  addEventListener('scroll', pull, { passive: true }); addEventListener('resize', () => { place(); pull(); }); new ResizeObserver(() => { place(); pull(); }).observe(document.body); place(); pull();
  // Dos toques seguidos abren: suena la madera y la página avanza sola hasta entrar
  let knocks = 0, lastKnock = 0, audio = null, ride = 0;
  const thump = () => { try { audio ||= new AudioContext(); const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.09); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.18); } catch {} };
  const stop = () => { cancelAnimationFrame(ride); ride = 0; };
  for (const ev of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(ev, stop, { passive: true });
  const enter = () => { const b = root.getBoundingClientRect(), y0 = scrollY, y1 = y0 + b.top + (b.height - innerHeight) * 0.92, t0 = performance.now(); if (calm) return scrollTo({ top: y1, behavior: 'instant' });
    const go = (n) => { const k = Math.min(1, Math.max(0, n - t0) / 3400), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; scrollTo({ top: y0 + (y1 - y0) * e, behavior: 'instant' }); ride = k < 1 ? requestAnimationFrame(go) : 0; }; ride = requestAnimationFrame(go); };
  const knock = () => { if (p > 0.2) return; const n = performance.now(); knocks = n - lastKnock < 1500 ? knocks + 1 : 1; lastKnock = n; hit = 1; thump(); if (knocks === 2) { knocks = 0; setTimeout(enter, 380); } };
  // Toque corto (dedo o mouse) = un golpe. Con pointerup en vez de click, iOS no se traga el segundo toque como zoom.
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { if (e.button === 0 || e.pointerType !== 'mouse') down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }; });
  canvas.addEventListener('pointerup', (e) => { const d = down; down = null; if (d && e.pointerId === d.id && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 14 && performance.now() - d.t < 700) knock(); });
  canvas.addEventListener('pointercancel', () => { down = null; });
  canvas.addEventListener('dblclick', (e) => e.preventDefault()); canvas.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) knock(); } });
  await st.start();
}
