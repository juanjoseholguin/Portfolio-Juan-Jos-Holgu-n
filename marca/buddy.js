import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// Holgui: personaje 3D que acompaña toda la página, camina cuando haces scroll,
// saluda en cada sección, sigue el cursor con los ojos y salta al hacer clic.
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

const LINES = {
  hero: "Hi! I'm Holgui, Juan's sidekick.",
  about: 'He designs and he codes.',
  toolbox: 'Grab a ball and pull it out!',
  work: 'Every project is a story.',
  roulette: 'Spin the wheel!',
  sketch: 'It all starts with a sketch.',
  services: 'Need any of these?',
  lights: 'Pick a card, any card.',
  'tv-sec': 'Award-winning stop motion!',
  city: 'Welcome to Cali at night.',
  awards: 'The hall of fame ✨',
  contact: 'Go on, say hi to Juan!',
};

export function createBuddy() {
  const wrap = document.createElement('div');
  wrap.className = 'buddy';
  wrap.innerHTML = '<p class="buddy-say" role="status"></p><canvas aria-label="Holgui, a 3D character. Click to make him jump."></canvas>';
  document.body.append(wrap);
  const canvas = wrap.querySelector('canvas');
  const bubble = wrap.querySelector('.buddy-say');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(28, 0.8, 0.1, 50);
  camera.position.set(0, 1.4, 8.2);
  camera.lookAt(0, 1.2, 0);
  const key = new THREE.DirectionalLight('#ffffff', 1.5); key.position.set(3, 5, 4); scene.add(key);
  const rim = new THREE.DirectionalLight('#ff8ad8', 1.6); rim.position.set(-4, 2.5, -3); scene.add(rim);

  const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.22, ...o });
  const BLUE = mat('#2347e8'), WHITE = mat('#f7f4ee', { roughness: 0.5 }), INK = mat('#111111', { roughness: 0.15 });
  const RED = mat('#e8322c'), LIME = mat('#d7ff3a'), YELLOW = mat('#ffd400');
  const PINK = mat('#ff7ab8', { transparent: true, opacity: 0.75, clearcoat: 0 });
  const add = (parent, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };

  const root = new THREE.Group(); scene.add(root);
  const body = new THREE.Group(); root.add(body);
  const torso = add(body, new THREE.CapsuleGeometry(0.72, 0.75, 12, 40), BLUE, 0, 1.35, 0);

  // Cara
  const face = new THREE.Group(); face.position.set(0, 1.48, 0.6); body.add(face);
  const eyes = [], pupils = [];
  for (const s of [-1, 1]) {
    const eye = new THREE.Group(); eye.position.set(s * 0.24, 0, 0); face.add(eye);
    add(eye, new THREE.SphereGeometry(0.2, 32, 24), WHITE).scale.set(1, 1.22, 0.62);
    const pupil = new THREE.Group(); pupil.position.z = 0.1; eye.add(pupil);
    add(pupil, new THREE.SphereGeometry(0.105, 24, 16), INK);
    add(pupil, new THREE.SphereGeometry(0.035, 12, 8), WHITE, 0.04, 0.05, 0.085);
    eyes.push(eye); pupils.push(pupil);
    add(face, new THREE.SphereGeometry(0.085, 16, 12), PINK, s * 0.44, -0.2, -0.04).scale.set(1, 0.6, 0.35);
  }
  const mouth = add(face, new THREE.TorusGeometry(0.12, 0.03, 10, 28, Math.PI), INK, 0, -0.24, 0.07);
  mouth.rotation.z = Math.PI;

  // Gorro con estrella
  const hat = add(body, new THREE.SphereGeometry(0.76, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), RED, 0, 1.86, 0);
  hat.scale.y = 0.82;
  add(body, new THREE.TorusGeometry(0.73, 0.11, 16, 48), mat('#c4201b'), 0, 1.86, 0).rotation.x = Math.PI / 2;
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.08 : 0.19, a = (i / 10) * Math.PI * 2 + Math.PI / 2; starShape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const star = add(body, new THREE.ExtrudeGeometry(starShape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.03, bevelSegments: 4 }), YELLOW, 0, 2.62, -0.03);

  // Brazos y piernas
  const limb = (r, l) => new THREE.CapsuleGeometry(r, l, 8, 20);
  const arms = [-1, 1].map((s) => {
    const p = new THREE.Group(); p.position.set(s * 0.72, 1.5, 0); body.add(p);
    add(p, limb(0.13, 0.42), BLUE, 0, -0.3, 0);
    add(p, new THREE.SphereGeometry(0.17, 24, 16), WHITE, 0, -0.64, 0);
    return p;
  });
  const legs = [-1, 1].map((s) => {
    const p = new THREE.Group(); p.position.set(s * 0.3, 0.6, 0); body.add(p);
    add(p, limb(0.14, 0.22), BLUE, 0, -0.18, 0);
    add(p, new THREE.SphereGeometry(0.24, 24, 16), WHITE, 0, -0.44, 0.08).scale.set(1, 0.68, 1.45);
    add(p, new THREE.SphereGeometry(0.24, 24, 16), LIME, 0, -0.55, 0.08).scale.set(1.06, 0.24, 1.5);
    return p;
  });

  // Sombra suave
  const sc = document.createElement('canvas'); sc.width = sc.height = 128;
  const g = sc.getContext('2d'), grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(0,0,0,.35)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; scene.add(shadow);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  resize(); addEventListener('resize', resize);

  // Diálogo
  let sayTimer;
  const say = (text) => {
    bubble.textContent = text; bubble.classList.remove('show'); void bubble.offsetWidth; bubble.classList.add('show');
    clearTimeout(sayTimer); sayTimer = setTimeout(() => bubble.classList.remove('show'), 3400);
  };

  // Estado de animación
  let t = 0, phase = 0, vel = 0, lastY = scrollY, jump = 0, spin = 0, wave = 0, blink = 0, nextBlink = 2, walkTo = 0, facing = 0;
  const look = { x: 0, y: 0 }, target = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    target.x = clamp((e.clientX - (r.left + r.width / 2)) / (innerWidth / 2), -1, 1);
    target.y = clamp((e.clientY - (r.top + r.height * 0.35)) / (innerHeight / 2), -1, 1);
  });
  const quips = ['Wheee!', 'Boing!', 'Again!', 'Hire Juan 😉', 'I love good kerning.'];
  canvas.addEventListener('click', () => { jump = 1; spin = 1; say(quips[(Math.random() * quips.length) | 0]); });

  // Secciones: cambia de lado caminando y saluda
  let side = 'right', current = '';
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const name = [...e.target.classList].find((c) => LINES[c]);
    if (!name || name === current) return;
    current = name; wave = 1; say(LINES[name]);
    const next = ['about', 'sketch', 'lights', 'awards'].includes(name) ? 'left' : 'right';
    if (next !== side) { side = next; wrap.classList.toggle('left', side === 'left'); walkTo = 1.1; facing = side === 'left' ? -1 : 1; }
  }), { threshold: 0.45 });
  Object.keys(LINES).forEach((c) => document.querySelectorAll('section.' + c).forEach((s) => io.observe(s)));
  setTimeout(() => { wave = 1; say(LINES.hero); }, 600);

  const clock = new THREE.Clock();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 1 / 20);
    if (document.hidden) return;
    t += dt;
    const v = (scrollY - lastY) / Math.max(dt, 1 / 120); lastY = scrollY;
    vel += (clamp(v / 1800, -1, 1) - vel) * 0.08;
    walkTo = Math.max(0, walkTo - dt);
    const walk = reduce ? 0 : clamp(Math.abs(vel) * 1.6 + (walkTo > 0 ? 1 : 0), 0, 1);
    phase += dt * (5 + walk * 6);
    const sw = Math.sin(phase);

    legs[0].rotation.x = sw * 0.65 * walk; legs[1].rotation.x = -sw * 0.65 * walk;
    arms[0].rotation.x = -sw * 0.55 * walk; arms[1].rotation.x = sw * 0.55 * walk;
    arms[0].rotation.z = -0.18 - Math.sin(t * 2) * 0.04;
    const w = wave > 0 ? Math.sin(Math.min(wave, 0.85) / 0.85 * Math.PI / 2) : 0;
    arms[1].rotation.z = 0.18 + Math.sin(t * 2) * 0.04 + w * (2.5 + Math.sin(t * 16) * 0.35);
    wave = Math.max(0, wave - dt * 0.55);

    const breath = Math.sin(t * 2.2) * 0.012;
    torso.scale.set(1 + breath, 1 - breath, 1 + breath);
    body.position.y = Math.abs(sw) * 0.09 * walk;
    body.rotation.x = clamp(vel * 0.35, -0.25, 0.25);
    star.rotation.y += dt * 2;

    look.x += (target.x - look.x) * 0.08; look.y += (target.y - look.y) * 0.08;
    const face2 = walkTo > 0 ? facing * 1.1 : look.x * 0.45;
    if (jump > 0) { jump = Math.max(0, jump - dt * 1.5); spin = Math.max(0, spin - dt * 1.5); }
    root.position.y = Math.sin((1 - jump) * Math.PI) * (jump > 0 ? 0.8 : 0);
    root.rotation.y += (face2 - root.rotation.y) * 0.1;
    body.rotation.y = spin > 0 ? (1 - spin) * Math.PI * 2 : 0;
    body.rotation.z = -look.x * 0.06;
    pupils.forEach((p) => p.position.set(look.x * 0.06, -look.y * 0.05, 0.1));
    shadow.scale.setScalar(1 - root.position.y * 0.35);

    nextBlink -= dt;
    if (nextBlink < 0) { blink = 1; nextBlink = 2 + Math.random() * 3; }
    blink = Math.max(0, blink - dt * 7);
    const lid = 1 - Math.sin(blink * Math.PI) * 0.9;
    eyes.forEach((e) => (e.scale.y = lid));
    mouth.scale.set(1, jump > 0 || wave > 0.3 ? 1.6 : 1, 1);

    renderer.render(scene, camera);
  });
}
