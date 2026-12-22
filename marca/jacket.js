// Entrada: chaqueta acolchada con cremallera. Se jala el cierre (o se hace scroll) y aparece el sitio.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { lite, fitRatio } from './stage.js';
import { inflate, bake, pufferMaterial, studio, makeRenderer, PALETTE } from './puffer.js';

const FONT = (px) => `700 ${px}px Fredoka, "Arial Rounded MT Bold", system-ui, sans-serif`;
const TAPE = 0.05, PITCH = 0.036;
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const smooth = (t) => t * t * (3 - 2 * t);

// La misma apertura en GLSL (tela) y en JS (dientes y carro)
const DEFORM = /* glsl */ `
uniform float uS, uOut, uHalf;
float gapAt(float y){ float d = max(0., y - uS); return .62*d*d/(d + .09) + uOut; }
vec3 deform(vec3 p){ float s = p.x < 0. ? -1. : 1., ax = abs(p.x), g = gapAt(p.y);
  float f = 1. - .38*smoothstep(0., uHalf, ax)*(1. - smoothstep(0., .6, uOut));
  return vec3(s*(ax + g*f), p.y - .1*min(g, 1.)*ax, p.z + .2*min(g, .7)*exp(-ax*4.5)); }
`;
const gapAt = (y, s, out) => { const d = Math.max(0, y - s); return 0.62 * d * d / (d + 0.09) + out; };

export async function createJacket(root, { startOpen = false, onReveal, onOpen } = {}) {
  await Promise.race([document.fonts.load(FONT(40), 'holguín’s'), new Promise((r) => setTimeout(r, 2500))]);
  const canvas = root.querySelector('canvas'), btn = root.querySelector('button');
  const small = Math.min(innerWidth, innerHeight) < 600;
  const renderer = makeRenderer(canvas, small ? 1.75 : fitRatio(innerWidth, innerHeight, 2, lite ? 1.1e6 : 4.5e6));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const env = studio(renderer), scene = new THREE.Scene(); scene.environment = env.texture;
  const VH = small ? 3.3 : 2;
  const cam = new THREE.PerspectiveCamera(22, 1, 0.1, 40), dist = VH / 2 / Math.tan(11 * Math.PI / 180); cam.position.z = dist;
  const key = new THREE.DirectionalLight('#fff3e0', 1.35); key.position.set(-1.1, 2.4, 3.2); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.bias = -0.0006;
  Object.assign(key.shadow.camera, { left: -0.55, right: 0.55, top: 0.7, bottom: -0.7, near: 0.5, far: 8 });
  scene.add(key, key.target);

  const U = { uS: { value: 0 }, uOut: { value: 0 }, uHalf: { value: 1 } };
  let view = { w: 2, h: 2 }, tex, cloth = [], teeth, halfW = 1, H = 2.3;

  // ---------- Carro y tirador ----------
  const metal = new THREE.MeshStandardMaterial({ color: '#e9ecf2', metalness: 1, roughness: 0.24, envMapIntensity: 1.35 });
  const slider = new THREE.Group(), pull = new THREE.Group(); scene.add(slider);
  {
    const s = new THREE.Shape();
    s.moveTo(-0.075, 0.075); s.quadraticCurveTo(-0.082, 0.1, -0.055, 0.1); s.quadraticCurveTo(0, 0.062, 0.055, 0.1); s.quadraticCurveTo(0.082, 0.1, 0.075, 0.075);
    s.bezierCurveTo(0.07, 0.01, 0.05, -0.02, 0.05, -0.07); s.quadraticCurveTo(0.05, -0.09, 0.03, -0.09); s.lineTo(-0.03, -0.09); s.quadraticCurveTo(-0.05, -0.09, -0.05, -0.07); s.bezierCurveTo(-0.05, -0.02, -0.07, 0.01, -0.075, 0.075);
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.03, bevelOffset: -0.022, bevelThickness: 0.03, bevelSegments: 10, curveSegments: 20 }), metal);
    body.position.z = 0.045;
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.0095, 12, 28, Math.PI), metal); loop.rotation.set(0, Math.PI / 2, Math.PI / 2); loop.position.set(0, 0, 0.082);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.0085, 12, 32), metal); ring.position.set(0, -0.03, 0);
    // Tirador de caucho con la palabra en relieve
    const r = 0.034, w = 0.052, t = -0.045, b = -0.4, p = new THREE.Shape();
    p.moveTo(-w + r, b); p.lineTo(w - r, b); p.quadraticCurveTo(w, b, w, b + r); p.lineTo(w * 0.82, t - r); p.quadraticCurveTo(w * 0.8, t, w * 0.8 - r, t); p.lineTo(-w * 0.8 + r, t); p.quadraticCurveTo(-w * 0.8, t, -w * 0.82, t - r); p.lineTo(-w, b + r); p.quadraticCurveTo(-w, b, -w + r, b);
    const hole = new THREE.Path(); hole.absarc(0, t - 0.03, 0.013, 0, Math.PI * 2, true); p.holes.push(hole);
    const rubber = new THREE.MeshPhysicalMaterial({ color: PALETTE.letter, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35 });
    const tab = new THREE.Mesh(new THREE.ExtrudeGeometry(p, { depth: 0.014, bevelEnabled: true, bevelSize: 0.007, bevelThickness: 0.007, bevelSegments: 5, curveSegments: 12 }), rubber);
    const c = document.createElement('canvas'); c.width = 128; c.height = 512; const x = c.getContext('2d');
    x.translate(64, 256); x.rotate(Math.PI / 2); x.fillStyle = '#0b4f26'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = FONT(98); x.fillText('PULL ME', 0, 6, 480);
    const ct = new THREE.CanvasTexture(c); ct.colorSpace = THREE.SRGBColorSpace; ct.anisotropy = 8;
    const word = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.28), new THREE.MeshStandardMaterial({ map: ct, transparent: true, roughness: 0.5 })); word.position.set(0, -0.255, 0.0225);
    pull.add(ring, tab, word); pull.position.set(0, -0.012, 0.108); slider.add(body, loop, pull);
    slider.traverse((o) => { if (o.isMesh && o !== word) { o.castShadow = true; o.receiveShadow = true; } });
  }

  // ---------- Letras ----------
  const drawLetters = (cw, ch, k) => (c) => {
    // k: píxeles por unidad. La cremallera pasa entre "holg|uín’s" y "port|folio".
    const lines = [['holg', 'uín’s'], ['port', 'folio']], gap = (small ? 0.12 : 0.1) * k, side = view.w * (small ? 0.045 : 0.035) * k, lead = small ? 34 : 8, avail = view.w * k / 2 - gap - side;
    c.font = FONT(100); c.letterSpacing = small ? '9px' : '4px';
    const box = (t) => { const m = c.measureText(t); return { l: m.actualBoundingBoxLeft, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent }; };
    const m = lines.map((l) => l.map(box)), top = (view.h / 2 - (small ? 0.86 : 0.33)) * k, bot = (-view.h / 2 + (small ? 0.3 : 0.1)) * k;
    const maxW = Math.max(...m.flat().map((b) => b.w)) + 6;
    const hs = m.map((l) => ({ a: Math.max(...l.map((b) => b.a)), d: Math.max(...l.map((b) => b.d)) })), total = hs.reduce((s, b) => s + b.a + b.d, 0) + lead;
    const sx = Math.min(avail / maxW, (top - bot) / total * 1.12), sy = Math.min((top - bot) / total, sx * (small ? 1.3 : 1.7));
    let y = ch / 2 - (top + bot) / 2 - total * sy / 2;
    lines.forEach((l, i) => {
      y += hs[i].a * sy;
      l.forEach((t, j) => {
        const b = m[i][j], fit = Math.min(avail / (b.w + 6), sx * (small ? 1.06 : 1.22));
        c.save(); c.translate(j ? cw / 2 + gap : cw / 2 - gap - b.w * fit, y); c.scale(fit, sy); c.translate(b.l + (j ? 3 : -3), 0);
        c.lineWidth = 1.5; c.fillText(t, 0, 0); c.strokeText(t, 0, 0); c.restore();
      });
      y += (hs[i].d + lead) * sy;
    });
  };

  const patch = (mat) => {
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + DEFORM)
        .replace('#include <beginnormal_vertex>', 'vec3 dA = deform(position + vec3(.004*sign(position.x + .00001*uv.x),0,0)) - deform(position), dB = deform(position + vec3(0,.004,0)) - deform(position); vec3 objectNormal = normalize(cross(dA*sign(position.x + .00001*uv.x), dB));')
        .replace('#include <begin_vertex>', 'vec3 transformed = deform(position);');
    };
    return mat;
  };

  function build() {
    const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
    view = { w: VH * w / h, h: VH }; H = VH * 1.18; halfW = view.w / 2 * 1.08; U.uHalf.value = halfW;
    const size = new THREE.Vector2(halfW * 2, H), iw = Math.round(small ? 760 : 1200), ih = Math.round(iw * H / size.x), k = iw / size.x;
    const old = tex;
    tex = bake(renderer, { ink: inflate(iw, ih, drawLetters(iw, ih, k)), size, texWidth: Math.min(small ? 1500 : 2800, Math.round(w * renderer.getPixelRatio() * 1.08)), pitch: small ? 0.36 : 0.31, zip: true, tape: TAPE, depth: 0.78 });
    old?.dispose(); cloth.forEach((m) => { scene.remove(m); m.geometry.dispose(); m.material.dispose(); }); cloth = [];
    const mat = patch(pufferMaterial(tex));
    const shade = new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: DEFORM + 'varying float vA; void main(){ float a = abs(position.x), s = position.x < 0. ? -1. : 1., g = gapAt(position.y); float u = a/.4; vA = pow(1.-u, 2.)*.62*smoothstep(0., .25, g); float x = s*max(g - a*min(1., g*1.6) + .03*(1.-u), 0.); gl_Position = projectionMatrix*modelViewMatrix*vec4(x, position.y, -.06, 1.); }',
      fragmentShader: 'varying float vA; void main(){ gl_FragColor = vec4(.02, .03, .05, vA); }',
    });
    for (const s of [-1, 1]) {
      const g = new THREE.PlaneGeometry(halfW, H, 64, 200), uv = g.attributes.uv; g.translate(s * halfW / 2, 0, 0);
      for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) + (s > 0 ? 1 : 0)) / 2);
      // el vértice del centro no puede ser ambiguo: cada lado se queda de su lado
      const pos = g.attributes.position; for (let i = 0; i < pos.count; i++) if (Math.abs(pos.getX(i)) < 1e-5) pos.setX(i, s * 1e-4);
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.frustumCulled = false;
      const sg = new THREE.PlaneGeometry(0.4, H, 10, 120); sg.translate(s * 0.2, 0, 0);
      const sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) if (Math.abs(sp.getX(i)) < 1e-5) sp.setX(i, s * 1e-4);
      const sm = new THREE.Mesh(sg, shade); sm.frustumCulled = false; sm.renderOrder = -1;
      scene.add(m, sm); cloth.push(m, sm);
    }
    if (!teeth) {
      const g = new RoundedBoxGeometry(0.052, 0.0215, 0.034, 3, 0.008);
      const n = Math.ceil(H / PITCH) + 1; teeth = new THREE.InstancedMesh(g, metal, n * 2); teeth.castShadow = teeth.receiveShadow = true; teeth.frustumCulled = false; scene.add(teeth);
    }
    dirty = true;
  }

  // ---------- Estado ----------
  const REST = small ? 0.23 : 0.21, yAt = (p) => VH / 2 - p * VH;
  let mode = startOpen ? 'closing' : 'idle', p = startOpen ? 1.15 : 0.02, target = REST, out = 0, vel = 0, t0 = 0, from = 0, swing = 0, sv = 0, dirty = true, grab = null, wheelAt = 0, revealed = false, dead = false, last = performance.now(), mx = 0, my = 0, ex = 0, ey = 0, done;
  let frames = 0, slow = 0, n = 0, lastRaw = 0, ratio = renderer.getPixelRatio();
  const finished = new Promise((r) => { done = r; });
  build();

  const o = new THREE.Object3D();
  function place() {
    const s = yAt(p), n = teeth.count / 2; U.uS.value = s; U.uOut.value = out;
    for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) {
      const y = -H / 2 + (i + j * 0.5) * PITCH, g = gapAt(y, s, out), g2 = gapAt(y + 0.01, s, out), sd = j ? 1 : -1;
      o.position.set(sd * (g + 0.013), y, 0.02 + 0.2 * Math.min(g, 0.7)); o.rotation.set(0, 0, -sd * Math.atan((g2 - g) / 0.01)); o.updateMatrix(); teeth.setMatrixAt(j * n + i, o.matrix);
    }
    teeth.instanceMatrix.needsUpdate = true;
    slider.position.set(0, s, 0.012); pull.rotation.z = swing; pull.rotation.x = -0.05 - Math.min(Math.abs(vel) * 0.12, 0.35);
    key.target.position.set(0, s - 0.1, 0); key.position.set(-1.1, s + 2.3, 3.2);
    const u = innerHeight / VH, cy = (VH / 2 - s) * u;
    btn.style.transform = `translate(${innerWidth / 2 - 42}px, ${cy - 0.12 * u}px)`; btn.style.height = `${0.58 * u}px`;
  }
  function reveal() { if (!revealed) { revealed = true; onReveal?.(); } }
  function open() { if (mode === 'opening' || dead) return finished; mode = 'opening'; t0 = performance.now(); from = p; grab = null; root.classList.remove('grabbing'); return finished; }
  function finish() {
    dead = true; reveal(); root.hidden = true; ctl.abort(); onOpen?.(); done();
    tex.dispose(); env.dispose(); scene.traverse((m) => { m.geometry?.dispose(); m.material?.dispose?.(); }); renderer.dispose(); renderer.forceContextLoss();
    canvas.replaceWith(canvas.cloneNode());
  }
  // Baja resolución solo si de verdad mejora la fluidez; si no, la devuelve y no insiste
  let prev = null, tuned = false;
  function tune(ms) {
    if (tuned) return;
    if (prev && ms > prev.ms * 0.9) { ratio = prev.ratio; tuned = true; } else if (ms > 21 && ratio > 0.8) { prev = { ms, ratio }; ratio = Math.max(0.8, ratio * 0.75); } else { tuned = true; return; }
    renderer.setPixelRatio(ratio);
  }
  function tick(now) {
    if (dead) return;
    const dt = Math.min((now - last) / 1000, 0.04); last = now; const p0 = p;
    if (mode === 'opening') {
      const T = 0.35 + 0.95 * (1.2 - from), t = (now - t0) / 1000;
      p = from + (1.22 - from) * smooth(clamp(t / T)); out = Math.pow(clamp((t - T * 0.62) / 0.85), 2) * (halfW * 1.75 + 0.3);
      if (t > T * 0.62 + 0.86) return finish();
    } else if (mode === 'closing') {
      t0 ||= now; const t = (now - t0) / 1000; out = Math.pow(1 - clamp(t / 0.8), 2) * (halfW * 1.75 + 0.3);
      p = 1.22 + (REST - 1.22) * smooth(clamp((t - 0.5) / 1.3)); if (t > 1.85) mode = 'idle';
    } else {
      if (!grab && now - wheelAt > 420) target = REST;
      const k = grab ? 26 : now - wheelAt < 420 ? 14 : 7; p += (target - p) * (1 - Math.exp(-k * dt));
    }
    vel = (p - p0) / Math.max(dt, 0.004);
    if (p > 0.36 && mode !== 'closing') reveal();
    // péndulo del tirador
    const want = grab ? clamp(grab.dx * 0.9, -0.7, 0.7) : 0; sv += ((want - swing) * 90 - sv * 5.5 + (mode === 'idle' && !grab ? vel * 3 : 0)) * dt; swing = clamp(swing + sv * dt, -0.9, 0.9);
    ex += (mx - ex) * 0.06; ey += (my - ey) * 0.06;
    scene.environmentRotation.set(ey * 0.28 + Math.sin(now / 2600) * 0.045, ex * 0.55, 0);
    cam.position.x = ex * 0.1; cam.position.y = -ey * 0.06; cam.lookAt(0, 0, 0);
    place(); renderer.render(scene, cam);
    // baja la resolución solo si el equipo no llega a ~45 fps
    if (++frames > 20) { slow += now - lastRaw; if (++n === 24) { const ms = slow / n; n = slow = 0; tune(ms); } }
    lastRaw = now; requestAnimationFrame(tick);
  }

  // ---------- Entradas: jalar, rueda, deslizar, teclado ----------
  const ctl = new AbortController(), on = (el, ev, fn, extra) => el.addEventListener(ev, fn, { signal: ctl.signal, ...extra });
  const fromY = (y) => y / innerHeight;
  on(btn, 'pointerdown', (e) => { if (mode !== 'idle') return; e.preventDefault(); btn.setPointerCapture(e.pointerId); grab = { off: fromY(e.clientY) - p, x: e.clientX, y: e.clientY, dx: 0, moved: false }; target = p; root.classList.add('grabbing'); });
  on(btn, 'pointermove', (e) => { if (!grab) return; if (Math.hypot(e.clientX - grab.x, e.clientY - grab.y) > 6) grab.moved = true; grab.dx = (e.clientX - innerWidth / 2) / innerHeight * 2; target = clamp(fromY(e.clientY) - grab.off, 0.1, 1.05); });
  const drop = () => { if (!grab) return; const tap = !grab.moved; grab = null; root.classList.remove('grabbing'); if (tap || target > 0.52) open(); };
  on(btn, 'pointerup', drop); on(btn, 'pointercancel', () => { grab = null; root.classList.remove('grabbing'); });
  on(btn, 'click', (e) => { if (e.detail === 0) open(); });
  const nudge = (d) => { if (mode !== 'idle' || grab) return; wheelAt = performance.now(); target = clamp(target + d, REST, 1); if (target > 0.55) open(); };
  on(window, 'wheel', (e) => { e.preventDefault(); nudge(e.deltaY * 0.0008); }, { passive: false });
  let ty = 0; on(root, 'touchstart', (e) => { ty = e.touches[0].clientY; }, { passive: true });
  on(root, 'touchmove', (e) => { e.preventDefault(); if (grab) return; const y = e.touches[0].clientY; nudge((ty - y) / innerHeight * 0.9); ty = y; }, { passive: false });
  on(window, 'keydown', (e) => { if (['ArrowDown', 'PageDown', ' ', 'Escape', 'End'].includes(e.key) && !e.target.closest?.('a,input,textarea')) { e.preventDefault(); open(); } });
  on(window, 'pointermove', (e) => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  let rz, lw = innerWidth; on(window, 'resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (dead) return; if (small && innerWidth === lw) { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); return; } lw = innerWidth; build(); }, 180); });
  on(canvas, 'webglcontextlost', finish);

  root.hidden = false; place(); await renderer.compileAsync(scene, cam); renderer.render(scene, cam); requestAnimationFrame((t) => { last = t; tick(t); });
  return { open, finished };
}
