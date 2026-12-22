import * as THREE from 'three';
import { makeSkillBalls } from '../src/skill-balls.js';

// Máquina de chicles: las herramientas son chicles 3D dentro del vidrio.
// Meter una moneda (o tocar un chicle) gira la perilla y suelta uno en la bandeja.
const INFO = {
  Figma: 'App to design interfaces and prototypes.', Illustrator: 'Vector art, logos and illustration.', Photoshop: 'Photo editing and digital composition.',
  'After Effects': 'Motion graphics and animation.', JavaScript: 'The language that makes the web move.', TypeScript: 'JavaScript with types, for safer code.',
  React: 'Library to build interfaces with components.', n8n: 'Automations that connect apps and AI.', 'three.js': '3D in the browser, like this page.',
  Gemini: 'Google AI for text, images and agents.', Zeroheight: 'Where design systems get documented.', Blender: '3D modeling, lighting and rendering.',
};
const SKILLS = Object.keys(INFO);

export function createBalls(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); renderer.debug.checkShaderErrors = import.meta.env.DEV;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -50, 50);
  scene.add(new THREE.HemisphereLight('#ffffff', '#ff6b6b', 2.2));
  const key = new THREE.DirectionalLight('#ffffff', 2.4); key.position.set(3, 6, 8); scene.add(key);
  const balls = makeSkillBalls(SKILLS);
  scene.add(balls.group);

  // Etiquetas que no tienen logo: texto centrado y ajustado para que no se corte en la esfera
  balls.balls.forEach((m, i) => {
    const map = m.material?.map, name = SKILLS[i];
    if (!map?.image?.getContext || !['three.js', 'Blender', 'Zeroheight', 'Gemini', 'n8n', 'After Effects'].includes(name)) return;
    const c = map.image, x = c.getContext('2d');
    x.save(); x.clearRect(0, 0, c.width, c.height);
    let size = 44; x.font = `800 ${size}px Poppins, sans-serif`;
    while (x.measureText(name).width > c.width * 0.36 && size > 14) x.font = `800 ${--size}px Poppins, sans-serif`;
    x.fillStyle = '#120a2c'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name, c.width / 2, c.height / 2 + 2); x.restore();
    map.needsUpdate = true;
  });

  let W = 10, H = 6, pointer = null, active = false;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    W = 10; H = (10 * h) / w;
    Object.assign(camera, { left: -W / 2, right: W / 2, top: H / 2, bottom: -H / 2 });
    camera.updateProjectionMatrix();
    balls.setBounds({ minX: -W / 2, maxX: W / 2, minY: -H / 2, maxY: H / 2, r: Math.min(1.05, W / 9) });
  }
  resize(); addEventListener('resize', resize);
  const toWorld = (e) => { const r = canvas.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width - 0.5) * W, y: -((e.clientY - r.top) / r.height - 0.5) * H }; };
  canvas.addEventListener('pointermove', (e) => (pointer = toWorld(e)));
  canvas.addEventListener('pointerleave', () => (pointer = null));

  const sec = canvas.closest('section');
  const machine = sec.querySelector('.vend'), gum = sec.querySelector('.gum'), card = sec.querySelector('.gum-card');
  let out = null, busy = false;
  const putBack = () => {
    if (!out) return;
    out.visible = true; out = null;
    gum.classList.remove('drop'); gum.hidden = true; card.classList.remove('show');
  };
  const dispense = (i) => {
    if (busy) return;
    putBack();
    const pool = balls.balls.map((m, k) => k).filter((k) => balls.balls[k].visible);
    if (i == null) i = pool[(Math.random() * pool.length) | 0];
    busy = true;
    machine.classList.remove('turn'); void machine.offsetWidth; machine.classList.add('turn');
    const src = balls.balls[i];
    setTimeout(() => {
      src.visible = false; out = src;
      const img = src.material?.map?.image;
      gum.style.backgroundColor = src.material?.color ? '#' + src.material.color.getHexString() : '#fff';
      gum.style.backgroundImage = img?.toDataURL ? `radial-gradient(circle at 32% 28%, rgb(255 255 255 / 0.7), transparent 34%), radial-gradient(circle at 60% 70%, transparent 50%, rgb(0 0 0 / 0.25)), url(${img.toDataURL()})` : '';
      gum.hidden = false; gum.classList.remove('drop'); void gum.offsetWidth; gum.classList.add('drop');
      card.querySelector('b').textContent = SKILLS[i];
      card.querySelector('span').textContent = INFO[SKILLS[i]];
      setTimeout(() => { card.classList.add('show'); busy = false; }, 750);
    }, 650);
  };
  sec.querySelector('.coin-btn').addEventListener('click', () => dispense());
  gum.addEventListener('click', putBack);
  card.querySelector('.gum-back').addEventListener('click', putBack);
  canvas.addEventListener('pointerdown', (e) => {
    const p = toWorld(e);
    let best = -1, bd = Infinity;
    balls.balls.forEach((m, k) => { if (!m.visible) return; const d = Math.hypot(m.position.x - p.x, m.position.y - p.y); if (d < bd) { bd = d; best = k; } });
    if (best >= 0 && bd < balls.balls[best].scale.x * 1.2) dispense(best); else balls.kick(p);
  });

  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = clock.getDelta();
    if (!active) return;
    balls.update(dt, true, pointer);
    balls.group.children.forEach((m, i) => (m.rotation.z += dt * (i % 2 ? 0.3 : -0.3)));
    renderer.render(scene, camera);
  });
  new IntersectionObserver(([e]) => { active = e.isIntersecting; if (active) clock.getDelta(); }).observe(canvas);
}
