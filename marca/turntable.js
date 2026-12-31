// Inicio: un tocadiscos de verdad. Cada disco es un proyecto y cambia la palabra del título. Se puede rayar con la mano.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createStage, canvasTex, wood, calm } from './stage.js';
import { scratch } from './sfx.js';

const BE = 'https://www.behance.net/gallery/';
// Van de a cinco, en el mismo orden de las palabras del título: interfaces, brands, motion, systems, 3D worlds
const RECORDS = [
  ['Open Door', 'Community app, SUS 96.7', '/covers/259286577.webp', BE + '259286577/Open-Door-UI-UX', '#ff5a36', '#101014'],
  ['Carrera a la Locura', 'Board game, Best Visual Design 2026', '/covers/256507675.webp', BE + '256507675/Carrera-a-la-Locura-Board-Game-Visual-Identity', '#ffc21a', '#123fb8'],
  ['Besos de Vino', 'Stop motion, Best Audiovisual Design 2025', '/obj/besos-de-vino.webp', BE + '221578125/StopMotion-%28Animation%29-Poema-Besos-de-Vino', '#f3e4d0', '#7a0f22'],
  ['LORE', 'Design system, 24 components', '/covers/258911583.webp', BE + '258911583/LORE-Design-System-A-story-worth-keeping', '#c9b5ff', '#101014'],
  ['Night City', '3D portfolio in three.js', '/obj/city.webp', '/3d', '#ff3db8', '#2a1a86'],
  ['Dispensa', 'App to find your medicine', '/covers/260633019.webp', BE + '260633019/Dispensa-an-app-to-find-your-medicine', '#ff5c86', '#5a0f2a'],
  ['Dorsal', 'First job app, shown through a jersey', '/covers/260633055.webp', BE + '260633055/Dorsal-A-first-job-app-where-your-number-is-your-work', '#ffc21a', '#b3231a'],
  ['Wet Ink', 'Animated short, five minutes', '/covers/260486039.webp', BE + '260486039/Wet-Ink-an-animated-short-by-Juan-Jos-Holguin', '#ff3db8', '#101a5c'],
  ['Atlas UI', 'Design system that themes itself', '/covers/260082853.webp', BE + '260082853/Atlas-UI-A-design-system-that-themes-itself', '#a9b4ff', '#101014'],
  ['Overprint', '3D comic book game', '/covers/260453947.webp', BE + '260453947/Overprint-a-3D-comic-book-game', '#ffd400', '#c4126d'],
];

const VINYL_V = 'varying vec3 vW; varying vec3 vN; varying vec2 vP; void main(){ vP = position.xz; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }';
// El surco es una fibra circular: el brillo se abre en abanico y se queda quieto mientras el disco gira
const VINYL_F = `uniform vec3 uCol; uniform vec3 uC; uniform vec3 uAx; varying vec3 vW; varying vec3 vN; varying vec2 vP;
  float h1(float n){ return fract(sin(n * 91.17) * 4375.5); }
  float ns(float x){ float i = floor(x), f = fract(x); return mix(h1(i), h1(i + 1.), f * f * (3. - 2. * f)); }
  float fib(vec3 T, vec3 V, vec3 L, float e){ vec3 H = normalize(L + V); float d = dot(T, H); return pow(max(1. - d * d, 0.), e); }
  void main(){
    float r = length(vP), a = atan(vP.y, vP.x); vec3 V = normalize(cameraPosition - vW), R = normalize(vW - uC - uAx * dot(vW - uC, uAx)), T = normalize(cross(uAx, R));
    float play = smoothstep(.575, .6, r) * smoothstep(1.455, 1.44, r);
    float loud = .45 + .75 * ns(r * 46.) * ns(r * 13. + 4.) + .25 * ns(r * 150.);
    float gap = 1.; for (int i = 0; i < 4; i++) gap *= smoothstep(.0, .009, abs(r - (.76 + float(i) * .172 + h1(float(i)) * .03)));
    float fw = fwidth(r) * 190.; float line = mix(sin(r * 1200.) * .5 + .5, .5, clamp(fw, 0., 1.));
    vec3 N = normalize(vN + R * (line - .5) * .22 * play);
    vec3 col = uCol * (.05 + .22 * max(dot(N, normalize(vec3(-.3, 1., .4))), 0.));
    float g = play * gap * loud * (.72 + .5 * line);
    col += vec3(1., .95, .88) * fib(T, V, normalize(vec3(-.55, 1., -.75)), 190.) * g * .95;
    col += vec3(1., .3, .72) * fib(T, V, normalize(vec3(-1., .55, .35)), 120.) * g * .5;
    col += vec3(.28, .5, 1.) * fib(T, V, normalize(vec3(1., .6, -.2)), 120.) * g * .75;
    col += uCol * fib(T, V, normalize(vec3(.2, 1., .9)), 40.) * g * .55;
    float flat_ = 1. - play * gap; vec3 H = normalize(normalize(vec3(-.35, 1., -.7)) + V);
    col += vec3(1., .96, .9) * pow(max(dot(vN, H), 0.), 90.) * flat_ * .9;
    float F = pow(1. - max(dot(vN, V), 0.), 4.); col += mix(vec3(.35, .2, .6), vec3(.5, .45, .7), r / 1.5) * F * .55;
    col *= 1. - .05 * step(.997, ns(a * 60. + r * 300.));
    gl_FragColor = vec4(col, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export async function createTurntable(root, words) {
  const canvas = root.querySelector('canvas'), small = innerWidth < 860;
  // En computador el lienzo cubre toda la pantalla (sin bordes al acercarse) y solo la zona del tocadiscos recibe el puntero
  const pad = small ? canvas : root.appendChild(Object.assign(document.createElement('div'), { className: 'vinyl-pad' })), PART = 0.66;
  const st = createStage(canvas, {
    fov: 27, dpr: small ? 1.5 : 1.4, exposure: 1.12,
    strips: [['#fff4e4', -7, 14, -10, 16, 5, 7], ['#ff3db8', -16, 5, 5, 3, 13, 6], ['#2f6bff', 16, 7, -3, 4, 14, 8], ['#ffffff', 3, 16, 6, 9, 3, 4], ['#ff8a3d', 6, 3, 16, 14, 2, 3], ['#8a5cff', 0, 4, -18, 26, 3, 3]],
  });
  const { scene, camera, renderer } = st;
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, ...o }), phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, ...o });
  const rig = new THREE.Group(), deck = new THREE.Group(); scene.add(rig); rig.add(deck);
  const add = (geo, mat, x, y, z, parent = deck, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; };
  const cyl = (r0, r1, h, s = 48) => new THREE.CylinderGeometry(r0, r1, h, s);

  // Mueble de nogal lacado, placa superior y patas
  const walnut = wood('#5b2f18', '#200d05', '#93562e'), brushed = canvasTex(512, 512, (x, W, H) => { x.fillStyle = '#c4c4c8'; x.fillRect(0, 0, W, H); for (let i = 0; i < 2600; i++) { x.fillStyle = Math.random() > 0.5 ? '#fff' : '#77777e'; x.globalAlpha = Math.random() * 0.13; x.fillRect(Math.random() * W - 120, Math.random() * H, 60 + Math.random() * 400, 1); } });
  const alu = phys('#d9d9de', { map: brushed, roughness: 0.3, metalness: 1, anisotropy: 0.7 }), chrome = std('#f2f2f5', { roughness: 0.06, metalness: 1 }), black = phys('#0c0c0f', { roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  add(new RoundedBoxGeometry(4.7, 0.62, 3.7, 6, 0.09), phys('#ffffff', { map: walnut, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.08 }), 0, -0.33, 0);
  add(new RoundedBoxGeometry(4.5, 0.06, 3.5, 4, 0.03), phys('#15151a', { roughness: 0.36, metalness: 0.5, clearcoat: 0.7, clearcoatRoughness: 0.15 }), 0, 0, 0);
  for (const [x, z] of [[-1.95, -1.45], [1.95, -1.45], [-1.95, 1.45], [1.95, 1.45]]) add(cyl(0.24, 0.28, 0.26), alu, x, -0.76, z);

  // Plato con puntos de estrobo
  const CX = -0.5, plate = new THREE.Group(); plate.position.set(CX, 0.03, 0); deck.add(plate);
  const prof = [[0, 0.02], [1.5, 0.02], [1.6, 0.04], [1.63, 0.09], [1.63, 0.17], [1.6, 0.205], [1.53, 0.21], [0, 0.21]].map(([x, y]) => new THREE.Vector2(x, y));
  add(new THREE.LatheGeometry(prof, 128), phys('#dadade', { roughness: 0.24, metalness: 1 }), 0, 0, 0, plate);
  const dots = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.035, 0.012), std('#101014', { roughness: 0.6 }), 288), M = new THREE.Matrix4(), E = new THREE.Euler();
  for (let i = 0; i < 288; i++) { const r = Math.floor(i / 96), t = ((i % 96) / 96) * Math.PI * 2; M.makeRotationFromEuler(E.set(0, -t + Math.PI / 2, 0)); M.setPosition(Math.cos(t) * 1.632, 0.092 + r * 0.032, Math.sin(t) * 1.632); M.scale(new THREE.Vector3(1, 0.62, 1)); dots.setMatrixAt(i, M); }
  plate.add(dots); add(cyl(1.52, 1.52, 0.02, 96), std('#141416', { roughness: 0.95 }), 0, 0.22, 0, plate);

  // Disco: cuerpo, galleta impresa y eje
  const disc = new THREE.Group(); disc.position.y = 0.235; plate.add(disc);
  const vinyl = new THREE.ShaderMaterial({ vertexShader: VINYL_V, fragmentShader: VINYL_F, uniforms: { uCol: { value: new THREE.Color('#101014') }, uC: { value: new THREE.Vector3() }, uAx: { value: new THREE.Vector3(0, 1, 0) } } });
  const dp = [[0, 0], [1.485, 0], [1.5, 0.008], [1.5, 0.018], [1.48, 0.028], [0.52, 0.028], [0.5, 0.034], [0, 0.034]].map(([x, y]) => new THREE.Vector2(x, y));
  add(new THREE.LatheGeometry(dp, 160), vinyl, 0, 0, 0, disc);
  const labelMat = phys('#ffffff', { roughness: 0.55, clearcoat: 0.25 }), label = add(new THREE.CircleGeometry(0.5, 72).rotateX(-Math.PI / 2), labelMat, 0, 0.0365, 0, disc, false);
  add(cyl(0.028, 0.034, 0.16, 20), chrome, 0, 0.32, 0, plate);
  await document.fonts?.ready;
  const labels = [], labelOf = (i) => labels[i] ??= (([name, sub, , , c]) => canvasTex(640, 640, (x, W) => {
    const R = W / 2; x.fillStyle = c; x.fillRect(0, 0, W, W); x.fillStyle = x.strokeStyle = '#141210'; x.textAlign = 'center';
    x.lineWidth = 3; x.beginPath(); x.arc(R, R, R - 16, 0, 7); x.stroke(); x.beginPath(); x.arc(R, R, 74, 0, 7); x.stroke();
    x.font = '800 96px "Bricolage Grotesque", sans-serif'; x.fillText('holguín', R, 178);
    let fs = 64; do { x.font = `italic 400 ${fs}px "Instrument Serif", serif`; fs -= 4; } while (x.measureText(name).width > 470); x.fillText(name, R, 480);
    x.font = '500 25px "Inter Tight", sans-serif'; x.fillText(sub.split(',')[0], R, 526); x.fillText('Cali', R, 566);
    x.textAlign = 'left'; x.font = '700 32px "Inter Tight", sans-serif'; x.fillText(`Side ${'AB'[i % 2]}`, 74, R + 10); x.textAlign = 'right'; x.fillText('33 rpm', W - 66, R + 10);
  }))(RECORDS[i]);

  // Brazo en S, contrapeso, cápsula y base
  const PX = 1.62, PZ = -1.12, arm = new THREE.Group(), tilt = new THREE.Group(); arm.position.set(PX, 0, PZ); arm.add(tilt); deck.add(arm);
  add(cyl(0.36, 0.4, 0.1), alu, PX, 0.08, PZ); add(cyl(0.2, 0.24, 0.3), black, PX, 0.26, PZ); add(cyl(0.12, 0.12, 0.18), chrome, 0, 0.5, 0, arm); tilt.position.y = 0.52;
  const L = 2.5, curve = new THREE.CatmullRomCurve3([[0, 0, -0.5], [0, 0, 0], [0, 0, 0.85], [0.1, 0, 1.4], [0.06, -0.02, 1.95], [-0.05, -0.05, 2.28]].map((p) => new THREE.Vector3(...p)));
  add(new THREE.TubeGeometry(curve, 72, 0.036, 14), chrome, 0, 0, 0, tilt);
  const w1 = add(cyl(0.17, 0.17, 0.3), alu, 0, 0, -0.55, tilt), w2 = add(cyl(0.172, 0.172, 0.07), black, 0, 0, -0.42, tilt); w1.rotation.x = w2.rotation.x = Math.PI / 2;
  const hs = new THREE.Group(); hs.position.set(-0.07, -0.07, 2.38); hs.rotation.set(0.05, -0.36, 0); tilt.add(hs);
  add(new RoundedBoxGeometry(0.18, 0.045, 0.42, 3, 0.02), black, 0, 0, 0, hs); add(new RoundedBoxGeometry(0.14, 0.11, 0.24, 3, 0.02), phys('#ff5a1f', { roughness: 0.3, clearcoat: 1 }), 0, -0.075, 0.05, hs); add(new THREE.ConeGeometry(0.014, 0.07, 8).rotateX(Math.PI), chrome, 0, -0.155, 0.1, hs, false);
  const lift = add(new THREE.CapsuleGeometry(0.012, 0.16, 4, 8), chrome, 0.15, 0.02, 0.08, hs, false); lift.rotation.z = 1.1;

  // Mandos: botón, luz de estrobo, control de velocidad
  add(cyl(0.2, 0.2, 0.05), alu, -2.02, 0.05, 1.5); add(cyl(0.15, 0.15, 0.03), std('#e8e8ec', { roughness: 0.2, metalness: 1 }), -2.02, 0.085, 1.5);
  add(cyl(0.1, 0.12, 0.2), black, -2.02, 0.12, 1.02); const led = add(new THREE.SphereGeometry(0.035, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff2a1a').multiplyScalar(3) }), -1.95, 0.18, 0.98, deck, false);
  const redLight = new THREE.PointLight('#ff3018', 1.1, 1.4, 1.8); redLight.position.set(-1.86, 0.24, 0.92); deck.add(redLight);
  add(new THREE.BoxGeometry(0.06, 0.02, 1.1), std('#000', { roughness: 0.9 }), 2.0, 0.032, 0.95, deck, false); add(new RoundedBoxGeometry(0.26, 0.09, 0.13, 3, 0.03), alu, 2.0, 0.075, 0.8);
  for (let i = -5; i <= 5; i++) add(new THREE.BoxGeometry(i % 5 ? 0.06 : 0.11, 0.004, 0.01), std('#e9e9ee', { roughness: 0.5 }), 1.82, 0.033, 0.95 + i * 0.1, deck, false);

  // Funda con la portada, parada detrás
  const sleeve = new THREE.Group(); sleeve.position.set(0.35, 0.92, -2.35); sleeve.rotation.x = -0.24; deck.add(sleeve);
  const art = phys('#6a6a72', { emissive: '#ffffff', emissiveIntensity: 0.62, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3 }), card = std('#efe9dd', { roughness: 0.9 });
  add(new THREE.BoxGeometry(3.1, 3.1, 0.05), [card, card, card, card, art, card], 0, 0, 0, sleeve);
  const loader = new THREE.TextureLoader(), covers = [], coverOf = (i) => covers[i] ??= (([, , src]) => { const t = loader.load(src, () => { const a = t.image.width / t.image.height; t.repeat.set(a > 1 ? 1 / a : 1, a > 1 ? 1 : a); t.offset.set((1 - t.repeat.x) / 2, (1 - t.repeat.y) / 2); st.redraw(); }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })(RECORDS[i]);

  const key = new THREE.DirectionalLight('#fff1de', 2.6); key.position.set(-3.4, 7, -2.2); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 4; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02; Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 16 }); rig.add(key, key.target);
  const p1 = new THREE.PointLight('#ff3db8', 26, 14); p1.position.set(-4.5, 1.8, 2.6); const p2 = new THREE.PointLight('#2f6bff', 34, 14); p2.position.set(4.6, 2.2, 0.6); rig.add(p1, p2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(13, 11).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; void main(){ vec2 q = max(abs(v * vec2(13., 11.)) - vec2(1.9, 1.4), 0.); float d = length(q); gl_FragColor = vec4(.01, .0, .03, .82 * exp(-d * d * .75)); }' }));
  floor.position.y = -0.9; deck.add(floor);

  // Estado
  const REST = 1.02, IN = 0.585, OUT = 0.3; let cur = 0, busy = false, speed = 0, want = 0, th = REST, thT = REST, up = 1, upT = 1, played = 0, flip = 0, flipT = 0, p = 0, intro = 0, drop = 0, dropT = 0, armed = false, stopAuto = false;
  const wait = (ms) => new Promise((r) => setTimeout(r, calm ? 0 : ms));
  const q = (s) => root.querySelector(s);
  function dress(i) { coverOf((i + 1) % RECORDS.length); labelMat.map = labelOf(i); labelMat.needsUpdate = true; vinyl.uniforms.uCol.value.set(RECORDS[i][5]); art.map = art.emissiveMap = coverOf(i); art.needsUpdate = true; }
  function say(i) { const [name, sub, , url] = RECORDS[i], a = q('.np-link'); q('.np-link b').textContent = name; q('.np-link span').textContent = sub; a.href = url; a.target = url[0] === '/' ? '' : '_blank'; if (words) words.style.transform = `translateY(${(-(i % 5) * 1.12).toFixed(2)}em)`; }
  async function play(i, first) {
    if (busy) return; busy = true; const n = RECORDS.length; cur = (i + n) % n;
    if (!first) { upT = 1; await wait(260); thT = REST; await wait(520); dropT = 1; flipT += 1; await wait(330); }
    dress(cur); say(cur); dropT = 0; await wait(480); want = 3.49; thT = IN; await wait(720); upT = 0; played = 0; busy = false; st.redraw();
  }
  q('.np-prev').addEventListener('click', () => { stopAuto = true; play(cur - 1); }); q('.np-next').addEventListener('click', () => { stopAuto = true; play(cur + 1); });

  // Rayar: el disco sigue el dedo y al soltar vuelve a su velocidad
  const ray = new THREE.Raycaster(), m2 = new THREE.Vector2(), c3 = new THREE.Vector3(), mouse = new THREE.Vector2(); let grab = null, rot = 0;
  const hit = (e, o) => { const b = canvas.getBoundingClientRect(); m2.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); ray.setFromCamera(m2, camera); return ray.intersectObject(o, true)[0]; };
  const angle = (e) => { const h = hit(e, disc); if (!h) return null; const l = plate.parent.worldToLocal(h.point.clone()); return Math.atan2(l.z - plate.position.z, l.x - plate.position.x); };
  pad.addEventListener('pointerdown', (e) => { const a = angle(e); if (a === null) { if (hit(e, sleeve)) tap = [e.clientX, e.clientY]; return; } grab = { a, t: performance.now() }; speed = 0; scratch.start(); pad.setPointerCapture(e.pointerId); pad.classList.add('grab'); });
  pad.addEventListener('pointermove', (e) => {
    const b = canvas.getBoundingClientRect(); mouse.set(((e.clientX - b.left) / b.width) * 2 - 1, ((e.clientY - b.top) / b.height) * 2 - 1);
    if (!grab) return; const a = angle(e); if (a === null) return; let d = a - grab.a; d = Math.atan2(Math.sin(d), Math.cos(d)); const now = performance.now(); rot -= d; speed = Math.max(-26, Math.min(26, d / Math.max((now - grab.t) / 1000, 0.008))); grab.a = a; grab.t = now; scratch.move(speed);
  });
  let tap = null; pad.addEventListener('click', (e) => { if (tap && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) < 8) q('.np-link').click(); tap = null; });
  const free = () => { grab = null; scratch.stop(); pad.classList.remove('grab'); }; pad.addEventListener('pointerup', free); pad.addEventListener('pointercancel', free);

  const camA = new THREE.Vector3(), camB = new THREE.Vector3(), lookA = new THREE.Vector3(), lookB = new THREE.Vector3(), look = new THREE.Vector3(); let dist = 1;
  // En celular el lienzo ocupa toda la pantalla y el plato en reposo se dibuja dentro de la franja central
  let band = null;
  st.onResize = (w, h) => {
    if (small) { const y0 = 290, y1 = h - 206; band = { h: Math.max(180, y1 - y0), y: h / 2 - (y0 + y1) / 2 }; camera.fov = 2 * Math.atan(Math.tan(13.5 * Math.PI / 180) * h / band.h) * 180 / Math.PI; }
    const a = small ? w / band.h : (w * PART) / h; dist = a < 0.95 ? 1.28 * Math.pow(0.95 / a, 0.72) : 1.1; dist = small ? Math.max(dist, 1.26) : 1.1 * Math.max(1, 1.17 / a); };
  const damp = (a, b, k, dt) => a + (b - a) * (calm ? 1 : 1 - Math.exp(-dt * k));
  st.frame = (dt, t) => {
    if (armed || calm) intro = damp(intro, 1, 2.4, dt);
    if (!grab) speed = damp(speed, want, 2.2, dt); if (!grab) rot -= speed * dt; plate.rotation.y = rot;
    const moving = Math.abs(th - thT) > 0.002 || Math.abs(up - upT) > 0.01 || Math.abs(flip - flipT) > 0.005 || Math.abs(drop - dropT) > 0.005 || intro < 0.995;
    if (!busy && armed) { played += dt; if (up < 0.1) thT = Math.max(OUT, IN - played * 0.012); if (played > 8 && !stopAuto && p < 0.05 && !grab) play(cur + 1); }
    th = damp(th, thT, 4.5, dt); up = damp(up, upT, 7, dt); flip = damp(flip, flipT, 5, dt); drop = damp(drop, dropT, 7, dt);
    arm.rotation.y = th - 1.089; tilt.rotation.x = 0.032 - up * 0.1 + (up < 0.05 ? Math.sin(rot * 2) * 0.0016 : 0);
    disc.position.y = 0.235 + drop * 1.1; disc.rotation.z = drop * 0.5; sleeve.rotation.y = -0.1 + flip * Math.PI * 2; sleeve.position.y = 0.92 + Math.sin(Math.min(1, Math.abs(flipT - flip)) * Math.PI) * 0.45;
    led.visible = Math.sin(t * 40) > -0.6;
    const e = p * p * (3 - 2 * p), k = 1 - intro;
    rig.rotation.set((mouse.y * 0.035) * (1 - e), -0.4 + mouse.x * 0.07 * (1 - e) - k * 1.7 + e * 0.4, 0); rig.position.y = Math.sin(t * 0.9) * 0.03 * (1 - e) + k * 2.2;
    camA.set(0, 6.4, 7.3).multiplyScalar(1.12 * dist); lookA.set(0.05, small ? 0.42 : 0.05, -0.35); camB.set(CX, small ? 4.3 : 2.05, 0.02); lookB.set(CX, 0.2, 0);
    camera.position.lerpVectors(camA, camB, e); look.lerpVectors(lookA, lookB, Math.min(1, e * 1.25)); camera.lookAt(look); if (band) camera.setViewOffset(st.w, st.h, 0, band.y * (1 - e), st.w, st.h); else camera.setViewOffset(st.w, st.h, -st.w * (1 - PART) / 2 * (1 - e), 0, st.w, st.h);
    disc.getWorldPosition(vinyl.uniforms.uC.value); vinyl.uniforms.uAx.value.set(0, 1, 0).transformDirection(disc.matrixWorld);
    if (moving) renderer.shadowMap.needsUpdate = true;
  };
  dress(0); await st.start(); say(0);
  const go = () => { if (armed) return; armed = true; setTimeout(() => play(0, true), calm ? 0 : 700); st.redraw(); };
  if (document.body.classList.contains('ready')) go(); else { const mo = new MutationObserver(() => { if (document.body.classList.contains('ready')) { mo.disconnect(); go(); } }); mo.observe(document.body, { attributes: true, attributeFilter: ['class'] }); }
  return { progress(v) { p = v; } };
}
