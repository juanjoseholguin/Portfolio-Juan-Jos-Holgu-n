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
  canvas.addEventListener('pointerdown', (e) => balls.kick(toWorld(e)));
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
