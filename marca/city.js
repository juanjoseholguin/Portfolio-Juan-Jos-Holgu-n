import * as THREE from 'three';

// Ciudad 3D: una avenida con edificios, vallas con los proyectos, gente caminando y carros.
export function createCity(canvas, projects, label) {
  const small = innerWidth < 760;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const SKY = new THREE.Color('#2a1d6e');
  scene.background = SKY;
  scene.fog = new THREE.Fog('#3a2a80', 60, 240);
  const camera = new THREE.PerspectiveCamera(small ? 62 : 50, 1, 0.1, 400);

  scene.add(new THREE.HemisphereLight('#a7b2ff', '#5a3a6a', 1.6));
  const sun = new THREE.DirectionalLight('#9fb4ff', 0.9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 160 });
  sun.shadow.bias = -0.0005;
  scene.add(sun, sun.target);

  const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
  const mesh = (geo, mat, x = 0, y = 0, z = 0, cast = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast; m.receiveShadow = true;
    return m;
  };

  const count = 8;
  const SPACING = 34;
  const LENGTH = count * SPACING + 60;

  // Calle, andenes, líneas y cebras
  const ROAD = 7, WALK = 5;
  scene.add(mesh(new THREE.PlaneGeometry(400, 600).rotateX(-Math.PI / 2), std('#cfc6b6'), 0, -0.02, -LENGTH / 2, false));
  scene.add(mesh(new THREE.PlaneGeometry(ROAD * 2, LENGTH + 80).rotateX(-Math.PI / 2), std('#3a3936', { roughness: 0.95 }), 0, 0, -LENGTH / 2 + 20, false));
  for (const s of [-1, 1]) scene.add(mesh(new THREE.BoxGeometry(WALK, 0.25, LENGTH + 80), std('#e9e4da'), s * (ROAD + WALK / 2), 0.12, -LENGTH / 2 + 20, false));
  const dash = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.25, 3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#f4efe4' }), Math.ceil(LENGTH / 8) + 10);
  for (let i = 0; i < dash.count; i++) dash.setMatrixAt(i, new THREE.Matrix4().makeTranslation(0, 0.01, 20 - i * 8));
  scene.add(dash);
  const zebra = new THREE.MeshBasicMaterial({ color: '#f4efe4' });
  for (let k = 0; k < count; k += 3) for (let j = -6; j <= 6; j += 1.4) scene.add(mesh(new THREE.PlaneGeometry(0.7, 4).rotateX(-Math.PI / 2), zebra, j, 0.012, -k * SPACING - 18, false));

  // Ventanas para las fachadas
  const winCanvas = document.createElement('canvas');
  winCanvas.width = winCanvas.height = 128;
  const g = winCanvas.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128);
  for (const [x, y, w, h] of [[18, 16, 40, 52], [72, 16, 40, 52], [18, 80, 40, 40], [72, 80, 40, 40]]) { g.fillStyle = Math.random() > 0.45 ? (Math.random() > 0.5 ? '#ffd27a' : '#ff9ad5') : '#1b1f33'; g.fillRect(x, y, w, h); }
  const winTex = new THREE.CanvasTexture(winCanvas);
  winTex.colorSpace = THREE.SRGBColorSpace;
  winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping;
  winTex.anisotropy = 4;

  const palette = ['#f6f2ea', '#efe6d6', '#e7d3bd', '#d9775b', '#9fb59a', '#f2c94c', '#e9eef2', '#c9d6e3', '#ffffff', '#2347e8'];
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const s of [-1, 1]) {
    let z = 30;
    while (z > -LENGTH - 40) {
      const w = 10 + rnd() * 10, d = 12 + rnd() * 8, h = 12 + rnd() * (rnd() > 0.8 ? 60 : 30);
      const tex = winTex.clone(); tex.needsUpdate = true; tex.repeat.set(Math.round(w / 3.2), Math.round(h / 3.6));
      const color = palette[Math.floor(rnd() * palette.length)];
      const b = mesh(new THREE.BoxGeometry(d, h, w), std(color, { emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 1.8, roughness: 0.7 }), s * (ROAD + WALK + 9 + d / 2), h / 2, z - w / 2);
      scene.add(b);
      scene.add(mesh(new THREE.BoxGeometry(d + 0.6, 0.6, w + 0.6), std('#2b2a28'), b.position.x, h + 0.3, b.position.z));
      z -= w + 1 + rnd() * 3;
    }
  }

  // Árboles y postes de luz
  const trunk = std('#6b4f3a'), leaf = std('#5f9a5b', { roughness: 1 }), leaf2 = std('#7fb26a', { roughness: 1 }), lamp = std('#232220', { metalness: 0.4, roughness: 0.4 });
  for (let z = 10; z > -LENGTH; z -= 17) for (const s of [-1, 1]) {
    const x = s * (ROAD + 1.2);
    if ((Math.round(z / 17) + (s > 0 ? 1 : 0)) % 2) {
      scene.add(mesh(new THREE.CylinderGeometry(0.18, 0.25, 3), trunk, x, 1.6, z));
      scene.add(mesh(new THREE.IcosahedronGeometry(1.8, 1), rnd() > 0.5 ? leaf : leaf2, x, 4.3, z));
    } else {
      scene.add(mesh(new THREE.CylinderGeometry(0.08, 0.1, 6), lamp, x, 3.1, z));
      scene.add(mesh(new THREE.BoxGeometry(1.4, 0.15, 0.3), lamp, x - s * 0.6, 6.1, z));
      scene.add(mesh(new THREE.SphereGeometry(0.28, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffe2a0' }), x - s * 1.1, 5.9, z, false));
    }
  }

  // Vallas con los proyectos
  const loader = new THREE.TextureLoader();
  const boards = [];
  const frameMat = std('#151413', { roughness: 0.5, metalness: 0.3 });
  const MSG = [null, ['2×', 'Premio Equinoccio', '#ffd400'], null, ['96.7', 'SUS on Open Door', '#7fd1ff'], null, ['OPEN', 'to work →', '#c9b5ff'], null, ['n8n', 'bots I built', '#ff7a45']];
  const msgTex = ([a, b, bg]) => { const cv = document.createElement('canvas'); cv.width = 808; cv.height = 632; const x = cv.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 808, 632); x.fillStyle = '#111'; x.font = '900 190px Inter Tight, sans-serif'; x.textAlign = 'center'; x.fillText(a, 404, 340, 760); x.font = 'italic 110px Instrument Serif, serif'; x.fillText(b, 404, 480, 760); const t = new THREE.CanvasTexture(cv); return t; };
  const pro = projects.slice(0, 4);
  const list = MSG.slice(0, 8).map((m, i) => (i % 2 === 0 ? (pro[i / 2] ? { cover: pro[i / 2].cover, url: pro[i / 2].url, name: pro[i / 2].name } : null) : { msg: m, url: m[0] === 'OPEN' ? '#contact' : m[0] === '2×' ? '#awards' : null, name: m[0] + ' ' + m[1] })).filter(Boolean);
  list.forEach((p, i) => {
    const s = i % 2 ? 1 : -1;
    const z = -14 - i * SPACING;
    const group = new THREE.Group();
    group.position.set(s * (ROAD + WALK + 0.5), 0, z);
    group.rotation.y = -s * 0.55;
    const W = 13, H = W * 632 / 808, LIFT = 7.5;
    for (const px of [-W / 3, W / 3]) group.add(mesh(new THREE.CylinderGeometry(0.22, 0.22, LIFT), frameMat, px, LIFT / 2, -0.3));
    group.add(mesh(new THREE.BoxGeometry(W + 0.8, H + 0.8, 0.5), frameMat, 0, LIFT + H / 2, -0.2));
    const tex = p.cover ? loader.load(p.cover) : msgTex(p.msg);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    face.position.set(0, LIFT + H / 2, 0.06);
    face.userData = { project: p, group };
    group.add(face);
    const neon = new THREE.Mesh(new THREE.BoxGeometry(W + 1.2, 0.15, 0.15), new THREE.MeshBasicMaterial({ color: ['#21c55e', '#ff3db8', '#2f6bff', '#ffd400'][i % 4] }));
    neon.position.set(0, LIFT - 0.3, 0.3); group.add(neon);
    const glow = new THREE.PointLight(['#21c55e', '#ff3db8', '#2f6bff', '#ffd400'][i % 4], 40, 22, 1.5); glow.position.set(0, LIFT + H / 2, 4); group.add(glow);
    // Lámparas sobre la valla
    for (const px of [-W / 3, 0, W / 3]) group.add(mesh(new THREE.BoxGeometry(0.2, 0.2, 1.2), frameMat, px, LIFT + H + 0.5, 0.4, false));
    scene.add(group);
    boards.push(face);
  });

  // Valla gigante: Besos de Vino en stop motion
  const bigVid = Object.assign(document.createElement('video'), { src: '/video/besos-de-vino.mp4', muted: true, loop: true, playsInline: true, preload: 'auto' });
  bigVid.setAttribute('muted', ''); bigVid.setAttribute('playsinline', '');
  const vtex = new THREE.VideoTexture(bigVid); vtex.colorSpace = THREE.SRGBColorSpace;
  const bigMat = new THREE.MeshBasicMaterial({ map: vtex, toneMapped: false });
  const big = new THREE.Mesh(new THREE.PlaneGeometry(26, 26 * 9 / 16), bigMat);
  big.position.set(0, 16, 16 - LENGTH - 34); scene.add(big);
  scene.add(mesh(new THREE.BoxGeometry(27.5, 26 * 9 / 16 + 1.5, 0.6), frameMat, 0, 16, 16 - LENGTH - 34.4));
  for (const px of [-8, 8]) scene.add(mesh(new THREE.BoxGeometry(0.6, 15, 0.6), frameMat, px, 7.5, 16 - LENGTH - 34.4));
  const bigGlow = new THREE.PointLight('#ff9ad5', 120, 60, 1.4); bigGlow.position.set(0, 16, 16 - LENGTH - 24); scene.add(bigGlow);
  new IntersectionObserver(([en]) => { if (en.isIntersecting) bigVid.play().catch(() => {}); else bigVid.pause(); }).observe(canvas);

  // Gente caminando
  const skin = ['#f1c9a5', '#d9a47a', '#a8734a', '#6b4429'].map((c) => std(c));
  const shirts = ['#2347e8', '#e3171f', '#21c55e', '#ffd400', '#121110', '#ffffff', '#ff7ab6', '#7a2bff'].map((c) => std(c));
  const pants = ['#2b2a28', '#3d4f7a', '#c9b79c'].map((c) => std(c));
  const people = [];
  const legGeo = new THREE.BoxGeometry(0.22, 0.9, 0.24).translate(0, -0.45, 0);
  const armGeo = new THREE.BoxGeometry(0.16, 0.75, 0.18).translate(0, -0.37, 0);
  const bodyGeo = new THREE.CapsuleGeometry(0.32, 0.55, 4, 10);
  const headGeo = new THREE.SphereGeometry(0.24, 16, 12);
  const N = small ? 26 : 46;
  for (let i = 0; i < N; i++) {
    const p = new THREE.Group();
    const sh = shirts[i % shirts.length], pa = pants[i % pants.length];
    const body = mesh(bodyGeo, sh, 0, 1.45, 0);
    const head = mesh(headGeo, skin[i % skin.length], 0, 2.15, 0);
    const legs = [-0.13, 0.13].map((x) => { const l = mesh(legGeo, pa, x, 0.95, 0); p.add(l); return l; });
    const arms = [-0.42, 0.42].map((x) => { const a = mesh(armGeo, sh, x, 1.75, 0); p.add(a); return a; });
    p.add(body, head);
    const side = i % 2 ? 1 : -1, dir = rnd() > 0.5 ? 1 : -1;
    p.position.set(side * (ROAD + 0.8 + rnd() * (WALK - 1.6)), 0.25, 20 - rnd() * (LENGTH + 40));
    p.rotation.y = dir > 0 ? Math.PI : 0;
    p.scale.setScalar(0.92 + rnd() * 0.18);
    people.push({ p, legs, arms, dir, speed: 1.1 + rnd() * 0.8, phase: rnd() * 6 });
    scene.add(p);
  }

  // Carros
  const cars = [];
  const carColors = ['#e3171f', '#f6f2ea', '#2347e8', '#ffd400', '#121110', '#21c55e'];
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.35, 16).rotateZ(Math.PI / 2);
  const wheelMat = std('#151413');
  const glass = std('#1e2a36', { roughness: 0.15, metalness: 0.6 });
  for (let i = 0; i < (small ? 6 : 10); i++) {
    const car = new THREE.Group();
    const paint = std(carColors[i % carColors.length], { roughness: 0.3, metalness: 0.4 });
    car.add(mesh(new THREE.BoxGeometry(2, 0.8, 4.2), paint, 0, 0.75, 0));
    car.add(mesh(new THREE.BoxGeometry(1.7, 0.7, 2.2), glass, 0, 1.45, -0.2));
    for (const [x, z] of [[-1, 1.3], [1, 1.3], [-1, -1.3], [1, -1.3]]) car.add(mesh(wheelGeo, wheelMat, x, 0.42, z));
    const dir = i % 2 ? 1 : -1;
    car.position.set(dir > 0 ? -3.4 : 3.4, 0, 20 - rnd() * (LENGTH + 40));
    car.rotation.y = dir > 0 ? Math.PI : 0;
    cars.push({ car, dir, speed: 7 + rnd() * 6 });
    scene.add(car);
  }

  // Cámara, puntero y clic
  let q = 0, qs = 0, active = false, mx = 0, my = 0;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let hovered = null;
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    mx = ndc.x; my = ndc.y;
  });
  canvas.addEventListener('pointerleave', () => ndc.set(9, 9));
  canvas.addEventListener('click', () => { if (hovered?.userData.project.url) { const u = hovered.userData.project.url; if (u.startsWith('#')) location.hash = u; else window.open(u, '_blank', 'noopener'); } });

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize);

  const clock = new THREE.Clock();
  const v = new THREE.Vector3();
  function render() {
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    qs += (q - qs) * 0.08;
    const z = 16 - qs * LENGTH;
    camera.position.set(Math.sin(qs * 9) * 1.4 + mx * 0.8, 3.4 + Math.sin(t * 2.2) * 0.04 + my * 0.4, z);
    camera.lookAt(mx * 4, 6.5 + my * 2, z - 30);
    sun.position.set(camera.position.x + 30, 60, z + 20);
    sun.target.position.set(camera.position.x, 0, z - 20);

    for (const h of people) {
      h.p.position.z -= h.dir * h.speed * dt * -1;
      if (h.p.position.z > 30) h.p.position.z -= LENGTH + 60;
      if (h.p.position.z < -LENGTH - 30) h.p.position.z += LENGTH + 60;
      const s = Math.sin(t * h.speed * 5 + h.phase) * 0.6;
      h.legs[0].rotation.x = s; h.legs[1].rotation.x = -s;
      h.arms[0].rotation.x = -s * 0.8; h.arms[1].rotation.x = s * 0.8;
    }
    for (const c of cars) {
      c.car.position.z += c.dir * c.speed * dt;
      if (c.car.position.z > 30) c.car.position.z -= LENGTH + 60;
      if (c.car.position.z < -LENGTH - 30) c.car.position.z += LENGTH + 60;
    }

    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(boards)[0]?.object || null;
    if (hit !== hovered) {
      hovered?.userData.group.scale.setScalar(1);
      hovered = hit;
      canvas.style.cursor = hit ? 'pointer' : '';
      canvas.classList.toggle('hot', !!hit);
      label.hidden = !hit;
      if (hit) label.innerHTML = `${escapeHtml(hit.userData.project.name)}`;
    }
    if (hovered) {
      hovered.userData.group.scale.lerp(v.set(1.06, 1.06, 1.06), 0.2);
      hovered.getWorldPosition(v); v.y += 5.5; v.project(camera);
      label.style.left = `${(v.x * 0.5 + 0.5) * canvas.clientWidth}px`;
      label.style.top = `${(-v.y * 0.5 + 0.5) * canvas.clientHeight}px`;
    }
    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(() => { if (active) render(); });

  return {
    progress(p, visible) {
      q = p;
      if (visible && !active) clock.getDelta();
      active = visible;
    },
  };
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
