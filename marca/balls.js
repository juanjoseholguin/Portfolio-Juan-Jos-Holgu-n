import * as THREE from 'three';
import { makeSkillBalls } from '../src/skill-balls.js';

// Pelotas 3D con física: caen, rebotan y se apartan del cursor.
export function createBalls(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -50, 50);
  scene.add(new THREE.HemisphereLight('#ffffff', '#3a2bff', 2.2));
  const key = new THREE.DirectionalLight('#ffffff', 2.4); key.position.set(3, 6, 8); scene.add(key);
  const skills = ['Figma', 'Illustrator', 'Photoshop', 'After Effects', 'JavaScript', 'TypeScript', 'React', 'n8n', 'three.js', 'Gemini', 'Zeroheight', 'Blender'];
  const balls = makeSkillBalls(skills);
  scene.add(balls.group);
  let W = 10, H = 6, pointer = null, active = false;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    W = 10; H = (10 * h) / w;
    Object.assign(camera, { left: -W / 2, right: W / 2, top: H / 2, bottom: -H / 2 });
    camera.updateProjectionMatrix();
    balls.setBounds({ minX: -W / 2, maxX: W / 2, minY: -H / 2, maxY: H / 2, r: Math.min(0.75, W / 13) });
  }
  resize(); addEventListener('resize', resize);
  const toWorld = (e) => { const r = canvas.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width - 0.5) * W, y: -((e.clientY - r.top) / r.height - 0.5) * H }; };
  canvas.addEventListener('pointermove', (e) => (pointer = toWorld(e)));
  canvas.addEventListener('pointerleave', () => (pointer = null));
  // Saca una pelota: crece, se acerca y te cuenta qué herramienta es
  const INFO = { Figma: 'App to design interfaces and prototypes.', Illustrator: 'Vector art, logos and illustration.', Photoshop: 'Photo editing and digital composition.', 'After Effects': 'Motion graphics and animation.', JavaScript: 'The language that makes the web move.', TypeScript: 'JavaScript with types, for safer code.', React: 'Library to build interfaces with components.', n8n: 'Automation workflows that connect apps and AI.', 'three.js': '3D graphics in the browser, like this page.', Gemini: 'Google AI for text, images and agents.', Zeroheight: 'Where design systems get documented.', Blender: '3D modeling, lighting and rendering.' };
  const tip = document.createElement('div'); tip.className = 'ball-tip'; tip.setAttribute('role', 'status'); canvas.parentElement.append(tip);
  let pulled = null;
  const release = () => { if (!pulled) return; scene.remove(pulled.clone); pulled.src.visible = true; pulled = null; tip.classList.remove('show'); };
  canvas.addEventListener('pointerdown', (e) => {
    const p = toWorld(e);
    if (pulled) return release();
    let best = -1, bd = Infinity;
    balls.balls.forEach((m, i) => { const d = Math.hypot(m.position.x - p.x, m.position.y - p.y); if (d < bd) { bd = d; best = i; } });
    const src = balls.balls[best];
    if (!src || bd > src.scale.x * 1.3) return balls.kick(p);
    const clone = src.clone(); scene.add(clone); src.visible = false;
    pulled = { src, clone, t: 0, from: src.position.clone(), s: src.scale.x };
    tip.innerHTML = `<b>${skills[best]}</b><span>${INFO[skills[best]] || ''}</span>`; tip.classList.add('show');
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') release(); });
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = clock.getDelta();
    if (!active) return;
    balls.update(dt, true, pointer);
    balls.group.children.forEach((m, i) => (m.rotation.z += dt * (i % 2 ? 0.3 : -0.3)));
    if (pulled) {
      pulled.t = Math.min(1, pulled.t + dt * 2.2);
      const x = pulled.t - 1, e = 1 + 2.7 * x * x * x + 1.7 * x * x;
      pulled.clone.position.set(pulled.from.x * (1 - e), pulled.from.y + (H * 0.12 - pulled.from.y) * e, 10);
      pulled.clone.scale.setScalar(pulled.s * (1 + e * 1.6));
      pulled.clone.rotation.set(0, Math.sin(performance.now() / 500) * 0.35, Math.sin(performance.now() / 700) * 0.1);
    }
    renderer.render(scene, camera);
  });
  new IntersectionObserver(([e]) => { active = e.isIntersecting; if (active) clock.getDelta(); }).observe(canvas);
}
