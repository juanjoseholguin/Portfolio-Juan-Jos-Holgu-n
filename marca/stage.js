// Base común de los objetos 3D: luz de estudio, ciclo que solo corre a la vista y resolución que se adapta al equipo
import * as THREE from 'three';

export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function studioEnv(renderer, strips) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50), new THREE.MeshBasicMaterial({ color: '#0b0a14', side: THREE.BackSide })));
  for (const [c, x, y, z, w, h, k] of strips) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  }
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, 0.02).texture; p.dispose(); return t;
}

export function createStage(canvas, { fov = 28, dpr = 1.5, strips, shadows = true, exposure = 1 }) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = shadows; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
  scene.environment = studioEnv(renderer, strips);
  let ratio = Math.min(devicePixelRatio, dpr), on = false, ready = false, last = 0, slow = 0, warm = 0;
  const st = { renderer, scene, camera, onResize: null, frame: null, w: 1, h: 1 };
  function size() {
    st.w = canvas.clientWidth || 1; st.h = canvas.clientHeight || 1;
    renderer.setPixelRatio(ratio); renderer.setSize(st.w, st.h, false);
    camera.aspect = st.w / st.h; st.onResize?.(st.w, st.h); camera.updateProjectionMatrix();
    if (ready && !on) renderer.render(scene, camera);
  }
  function tick(now) {
    if (!on) return;
    const ms = now - last; last = now;
    if (ms < 400 && warm++ > 20) { slow += ((ms > 42 ? 1 : 0) - slow) * 0.08; if (slow > 0.75 && ratio > 0.7 && document.hasFocus()) { ratio = Math.max(0.7, ratio * 0.78); slow = 0; warm = 0; size(); } }
    st.frame?.(Math.min(ms / 1000, 0.05), now / 1000); renderer.render(scene, camera);
    if (calm) { on = false; return; }
    requestAnimationFrame(tick);
  }
  st.start = async () => {
    size(); new ResizeObserver(size).observe(canvas);
    try { await renderer.compileAsync(scene, camera); } catch {}
    ready = true;
    new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) { last = performance.now(); warm = 0; requestAnimationFrame(tick); } }, { rootMargin: '5%' }).observe(canvas);
  };
  st.redraw = () => { if (ready && !on) { st.frame?.(0, 0); renderer.render(scene, camera); } };
  return st;
}

export const canvasTex = (w, h, draw, srgb = true) => {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};

// Madera: vetas largas con ondas lentas y poros finos
export function wood(base, dark, light) {
  return canvasTex(1024, 512, (x, W, H) => {
    x.fillStyle = base; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 230; i++) {
      const y0 = Math.random() * H, a = 3 + Math.random() * 14, f = 0.002 + Math.random() * 0.004, ph = Math.random() * 6;
      x.strokeStyle = Math.random() > 0.35 ? dark : light; x.globalAlpha = 0.05 + Math.random() * 0.2; x.lineWidth = 0.6 + Math.random() * 3.4;
      x.beginPath(); for (let u = 0; u <= W; u += 16) x.lineTo(u, y0 + Math.sin(u * f + ph) * a + Math.sin(u * f * 3.1 + ph) * a * 0.2); x.stroke();
    }
    x.strokeStyle = dark; x.lineWidth = 1; for (let i = 0; i < 2600; i++) { x.globalAlpha = 0.1 + Math.random() * 0.3; const u = Math.random() * W, v = Math.random() * H; x.beginPath(); x.moveTo(u, v); x.lineTo(u + 5 + Math.random() * 22, v + Math.random() - 0.5); x.stroke(); }
    x.globalAlpha = 1;
  });
}
