import { lite, fitRatio, calm } from './stage.js';
import { adTex, titleTex, createPlane } from './cityads.js';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

// Asfalto mojado: refleja la avenida, con charcos lisos y zonas secas
const WET = {
  name: 'WetRoad',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uNoise: { value: null }, fogColor: { value: new THREE.Color('#1b1440') } },
  vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW; varying float vD;
    void main(){ vUv = textureMatrix * vec4(position, 1.); vW = (modelMatrix * vec4(position, 1.)).xyz; vec4 m = modelViewMatrix * vec4(position, 1.); vD = -m.z; gl_Position = projectionMatrix * m; }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 fogColor; varying vec4 vUv; varying vec3 vW; varying float vD;
    uniform sampler2D uNoise;
    void main(){
      vec2 p = vW.xz; vec3 a = texture2D(uNoise, p * .0069).rgb, b = texture2D(uNoise, p * .022).rgb, g = texture2D(uNoise, p * .16).rgb; float big = a.r*.65 + b.g*.35, puddle = smoothstep(.46, .6, big), grit = g.b*.7 + g.r*.3;
      vec2 uv = vUv.xy / vUv.w; float rough = mix(1., .12, puddle);
      vec2 w = (texture2D(uNoise, p * .28).rg - .5) * mix(.03, .004, puddle);
      vec3 c = vec3(0.); for (int i = -1; i <= 1; i++) c += texture2D(tDiffuse, uv + w + vec2(0., float(i) * .022 * rough)).rgb * .333;
      vec3 asphalt = vec3(.028, .028, .04) * (.55 + grit * .9);
      float line = step(abs(p.x), .13) * step(.62, fract(p.y / 8.)) + smoothstep(.09, .06, abs(abs(p.x) - 6.55));
      asphalt = mix(asphalt, vec3(.55, .5, .4) * (.5 + grit*.5), clamp(line, 0., 1.) * .8);
      vec3 col = asphalt + c * mix(.2, .72, puddle);
      gl_FragColor = vec4(mix(col, fogColor, smoothstep(60., 240., vD)), 1.);
      #include <colorspace_fragment>
    }`,
};

// Ciudad 3D: una avenida con edificios, vallas con los proyectos, gente caminando y carros.
// Se arma por partes, cediendo el turno entre una y otra, para que el scroll no se trabe
const rest = () => new Promise((r) => setTimeout(r));
export async function createCity(canvas, projects, label) {
  const small = innerWidth < 760;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, powerPreference: 'high-performance' }); renderer.debug.checkShaderErrors = import.meta.env.DEV;
  const ratioFor = () => fitRatio(canvas.clientWidth, canvas.clientHeight, small ? 1.35 : 1, lite ? 0.62e6 : 2.2e6); let cut = 1;
  renderer.setPixelRatio(ratioFor());
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const SKY = new THREE.Color('#0d0a2a');
  scene.background = SKY;
  scene.fog = new THREE.Fog('#1b1440', 50, 240);
  const camera = new THREE.PerspectiveCamera(small ? 62 : 50, 1, 0.1, 400);

  scene.add(new THREE.HemisphereLight('#6f7cff', '#3a1f4a', 0.75));
  const sun = new THREE.DirectionalLight('#9fb4ff', 0.7);
  scene.add(sun, sun.target);

  // Entorno de noche con franjas de neón: da reflejos creíbles a carros, vidrios y marcos
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50), new THREE.MeshBasicMaterial({ color: '#0e0b26', side: THREE.BackSide })));
  for (const [c, x, y, z, w, h, k] of [['#ff3db8', -20, 6, 0, 3, 16, 5], ['#2f6bff', 20, 8, -8, 3, 20, 6], ['#ffd9a0', 0, 26, 0, 6, 34, 4], ['#ffb46a', 12, 4, 20, 14, 3, 4], ['#7fd1ff', -14, 12, -22, 16, 4, 4]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); envScene.add(m);
  }
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(envScene).texture; scene.environmentIntensity = 0.55; pm.dispose();

  await rest();
  // Cielo con degradado, luna y estrellas
  const sky = new THREE.Mesh(new THREE.SphereGeometry(330, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 v; float h(vec3 p){ return fract(sin(dot(p, vec3(12.98, 78.23, 37.7))) * 43758.5); }
      void main(){ vec3 d = normalize(v); float y = max(d.y, 0.); vec3 c = mix(vec3(.32, .1, .3), vec3(.05, .035, .17), smoothstep(0., .2, y)); c = mix(c, vec3(.008, .008, .04), smoothstep(.15, .8, y));
        vec3 g = floor(d * 190.); c += step(.9982, h(g)) * h(g + 3.) * smoothstep(.06, .3, y);
        float m = distance(d, normalize(vec3(.17, .4, -1.))); c += vec3(1.5, 1.42, 1.25) * smoothstep(.036, .034, m) + vec3(.22, .19, .3) * exp(-m * 9.); gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  sky.userData.live = true; scene.add(sky);

  const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
  const cache = new Map(), once = (key, make) => cache.get(key) || (cache.set(key, make()), cache.get(key));
  const glowMat = (color, k) => once(color + k, () => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) }));
  // Une en una sola malla todo lo fijo que comparte material: de miles de dibujos a unas decenas
  async function bake(root, slow) {
    root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), by = new Map();
    for (const m of [...root.children]) {
      if (!m.isMesh || m.isInstancedMesh || m.userData.live || Array.isArray(m.material)) continue;
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); g.clearGroups();
      if (!by.has(m.material)) by.set(m.material, []); by.get(m.material).push(g); root.remove(m);
    }
    for (const [mat, list] of by) { if (slow) await rest(); root.add(new THREE.Mesh(mergeGeometries(list), mat)); list.forEach((g) => g.dispose()); }
  }
  const mesh = (geo, mat, x = 0, y = 0, z = 0, cast = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast; m.receiveShadow = true;
    return m;
  };

  const count = 11;
  const SPACING = 27;
  const LENGTH = count * SPACING + 60;

  // Calle, andenes, líneas y cebras
  const ROAD = 7, WALK = 5;
  scene.add(mesh(new THREE.PlaneGeometry(400, 600).rotateX(-Math.PI / 2), std('#17142c'), 0, -0.04, -LENGTH / 2, false));
  // Ruido suave repetible: un solo muestreo reemplaza decenas de operaciones por píxel
  const noiseTex = () => {
    const n = 256, px = new Uint8Array(n * n * 4), grid = (c) => Array.from({ length: c * c }, Math.random);
    for (const [ch, c] of [[0, 32], [1, 32], [2, 128]]) { const g = grid(c); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * c, v = y / n * c, i = Math.floor(u), j = Math.floor(v), sm = (t) => t * t * (3 - 2 * t), f = sm(u - i), k = sm(v - j), at = (a, b) => g[(b % c) * c + (a % c)]; px[(y * n + x) * 4 + ch] = 255 * ((at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - k) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * k); } }
    const t = new THREE.DataTexture(px, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  };
  let road;
  { road = new Reflector(new THREE.PlaneGeometry(ROAD * 2, LENGTH + 80), { textureWidth: small ? 288 : lite ? 384 : 640, textureHeight: small ? 512 : lite ? 216 : 360, clipBias: 0.003, shader: WET, multisample: 0 }); road.material.uniforms.uNoise.value = noiseTex(); road.material.uniforms.fogColor.value = new THREE.Color('#1b1440'); }
  road.userData.live = true; road.rotation.x = -Math.PI / 2; road.position.set(0, 0, -LENGTH / 2 + 20); scene.add(road);
  for (const s of [-1, 1]) scene.add(mesh(new THREE.BoxGeometry(WALK, 0.25, LENGTH + 80), std('#6d6880', { roughness: 0.55 }), s * (ROAD + WALK / 2), 0.12, -LENGTH / 2 + 20, false));
  const zebra = new THREE.MeshBasicMaterial({ color: '#f4efe4' });
  for (let k = 0; k < count; k += 3) for (let j = -6; j <= 6; j += 1.4) scene.add(mesh(new THREE.PlaneGeometry(0.7, 4).rotateX(-Math.PI / 2), zebra, j, 0.012, -k * SPACING - 18, false));

  // Fachadas: atlas de 8×8 ventanas con marco, cortina y luz distinta; brilla solo lo encendido
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const cv = () => Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 });
  function facade(lit, frame, wide) {
    const cc = cv(), ce = cv(), cr = cv(), C = cc.getContext('2d'), E = ce.getContext('2d'), R = cr.getContext('2d');
    C.fillStyle = '#fff'; C.fillRect(0, 0, 1024, 1024); E.fillStyle = '#000'; E.fillRect(0, 0, 1024, 1024); R.fillStyle = 'rgb(0,215,0)'; R.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 2600; i++) { C.fillStyle = `rgba(40,30,60,${rnd() * 0.09})`; C.fillRect(rnd() * 1024, rnd() * 1024, 2 + rnd() * 60, 1 + rnd() * 5); }
    for (let y = 0; y < 8; y++) {
      C.fillStyle = 'rgba(20,15,40,.38)'; C.fillRect(0, y * 128 + 120, 1024, 8); C.fillStyle = 'rgba(255,255,255,.5)'; C.fillRect(0, y * 128 + 116, 1024, 3);
      for (let x = 0; x < 8; x++) {
        const w = wide ? 112 : 70, X = x * 128 + (128 - w) / 2, Y = y * 128 + (wide ? 14 : 24), H = wide ? 94 : 82;
        C.fillStyle = frame; C.fillRect(X - 5, Y - 5, w + 10, H + 10); C.fillStyle = '#10142a'; C.fillRect(X, Y, w, H); R.fillStyle = 'rgb(0,22,150)'; R.fillRect(X, Y, w, H);
        if (rnd() < lit) {
          const hue = rnd(), top = hue < 0.72 ? '#ffd08a' : hue < 0.86 ? '#ffe9cf' : hue < 0.94 ? '#8fc4ff' : '#ff8fd0', g = E.createLinearGradient(0, Y, 0, Y + H);
          g.addColorStop(0, top); g.addColorStop(1, '#6b3a18'); E.globalAlpha = 0.45 + rnd() * 0.55; E.fillStyle = g; E.fillRect(X, Y, w, H); E.globalAlpha = 1;
          E.fillStyle = 'rgba(20,8,10,.72)'; const kind = rnd();
          if (kind < 0.3) { E.fillRect(X, Y, w * 0.24, H); E.fillRect(X + w * 0.76, Y, w * 0.24, H); } else if (kind < 0.5) E.fillRect(X, Y, w, H * (0.2 + rnd() * 0.4)); else if (kind < 0.68) { E.beginPath(); E.arc(X + w * (0.3 + rnd() * 0.4), Y + H * 0.58, 8, 0, 7); E.fill(); E.fillRect(X + w * 0.36, Y + H * 0.66, 22, H * 0.34); }
        }
        E.fillStyle = '#000'; C.fillStyle = frame; for (const c of [C, E]) { c.fillRect(X + w / 2 - 2, Y, 4, H); c.fillRect(X, Y + H * 0.36, w, 3); }
      }
    }
    return [cc, ce, cr].map((c, i) => { const t = new THREE.CanvasTexture(c); if (i < 2) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; });
  }
  const FACES = []; for (const f of [[0.42, '#d9d3e6', false], [0.3, '#1c1b2b', true], [0.55, '#4a3b46', false]]) { await rest(); FACES.push(facade(...f)); }
  await rest();
  const palette = ['#8f8aa8', '#a58c86', '#7a4a4e', '#5d6f8c', '#b39a78', '#4d4a6b', '#7f97a8', '#3b3558'];
  const mats = []; for (let i = 0; i < 9; i++) { const [map, emissiveMap, orm] = FACES[i % 3]; mats.push(std(palette[i % palette.length], { map, emissive: '#ffffff', emissiveMap, emissiveIntensity: 1.35, roughness: 1, roughnessMap: orm, metalness: 1, metalnessMap: orm })); }
  const roofMat = std('#1b1930', { roughness: 0.9 }), trim = std('#57506e', { roughness: 0.6 });
  // vitrinas: luz cálida con repisas, lámparas y siluetas
  const shopTex = [0, 1, 2].map((v) => {
    const c = Object.assign(document.createElement('canvas'), { width: 768, height: 192 }), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 192);
    g.addColorStop(0, ['#ffe2ae', '#ffd1b0', '#e8dcff'][v]); g.addColorStop(1, ['#a8622e', '#a4483c', '#6a58a8'][v]); x.fillStyle = g; x.fillRect(0, 0, 768, 192);
    for (let i = 0; i < 6; i++) { const X = 64 + i * 128, l = x.createRadialGradient(X, 24, 2, X, 24, 70); l.addColorStop(0, '#fff'); l.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = l; x.fillRect(X - 70, 0, 140, 100); }
    x.fillStyle = 'rgba(40,16,14,.82)';
    for (let i = 0; i < 6; i++) { const X = i * 128 + 14; if ((i + v) % 3 === 0) { x.beginPath(); x.arc(X + 50, 84, 13, 0, 7); x.fill(); x.beginPath(); x.roundRect(X + 30, 98, 40, 94, 14); x.fill(); } else { for (const Y of [84, 124, 164]) { x.fillRect(X, Y, 100, 4); for (let j = 0; j < 6; j++) { const h = 10 + rnd() * 18; x.fillRect(X + 4 + j * 16, Y - h, 11, h); } } } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshBasicMaterial({ map: t });
  });
  const SHOP = ['#ff3db8', '#2f8bff', '#ffb000', '#21c55e', '#ff5a36', '#b48cff'], beacons = [];
  const box = new THREE.BoxGeometry(1, 1, 1);
  const put = (mat, x, y, z, w, h, d, cast = false) => { const m = mesh(box, mat, x, y, z, cast); m.scale.set(w, h, d); scene.add(m); return m; };
  // cada edificio recorta un trozo distinto del atlas para que no se repitan las luces
  const uvBox = (d, h, w) => { const g = new THREE.BoxGeometry(d, h, w), u = g.attributes.uv, ox = Math.floor(rnd() * 8) / 8, oy = Math.floor(rnd() * 8) / 8; for (let i = 0; i < u.count; i++) { const f = Math.floor(i / 4), wide = f < 2 ? w : d; u.setXY(i, ox + u.getX(i) * Math.round(wide / 3.1) / 8, oy + u.getY(i) * Math.max(1, Math.round(h / 3.3)) / 8); } const ix = [...g.index.array]; g.setIndex([...ix.slice(0, 12), ...ix.slice(24)]); return g; };
  for (const s of [-1, 1]) {
    let z = 30, k = 0;
    while (z > -LENGTH - 40) {
      const w = 10 + rnd() * 10, d = 12 + rnd() * 8, h = 13 + rnd() * (rnd() > 0.72 ? 58 : 26), x = s * (ROAD + WALK + 9 + d / 2), cz = z - w / 2, mat = mats[Math.floor(rnd() * mats.length)];
      const b = new THREE.Mesh(uvBox(d, h, w), mat); b.position.set(x, h / 2 + 4, cz); b.castShadow = b.receiveShadow = true; scene.add(b);
      put(trim, x, h + 4.25, cz, d + 0.7, 0.5, w + 0.7); put(roofMat, x, h + 4.52, cz, d, 0.06, w); put(trim, x, 4, cz, d + 0.5, 0.35, w + 0.5);
      if (h > 34) { const h2 = h * 0.28, t = new THREE.Mesh(uvBox(d * 0.66, h2, w * 0.66), mat); t.position.set(x, h + 4 + h2 / 2, cz); scene.add(t); put(roofMat, x, h + h2 + 8, cz, 0.18, 8, 0.18); put(trim, x, h + h2 + 4.2, cz, d * 0.7, 0.4, w * 0.7); const bc = put(glowMat('#ff2a2a', 2), x, h + h2 + 12, cz, 0.5, 0.5, 0.5); bc.userData.live = true; beacons.push(bc); }
      else { put(roofMat, x - d * 0.2, h + 5.2, cz, 2.6, 1.8, 2.2); put(roofMat, x + d * 0.22, h + 4.9, cz + w * 0.22, 1.6, 1.1, 1.6); }
      // planta baja: local con vitrina encendida, toldo y aviso de neón
      const col = SHOP[(k++ + (s > 0 ? 3 : 0)) % SHOP.length], fx = x - s * d / 2;
      put(roofMat, x, 2, cz, d, 4, w);
      put(shopTex[k % 3], fx - s * 0.03, 1.75, cz, 0.06, 2.5, w * 0.74);
      for (let j = -2; j <= 2; j++) put(roofMat, fx - s * 0.08, 1.75, cz + j * w * 0.148, 0.1, 2.6, 0.12);
      const aw = put(once('t' + col, () => std(col, { roughness: 0.7 })), fx - s * 0.8, 3.2, cz, 1.7, 0.1, w * 0.78, true); aw.rotation.z = s * 0.28;
      put(glowMat(col, 1.5), fx - s * 0.12, 3.75, cz, 0.12, 0.13, w * 0.7);
      z -= w + 0.6 + rnd() * 2;
    }
  }

  await rest();
  // Árboles y postes de luz
  const coneMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float y; void main(){ y = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float y; void main(){ gl_FragColor = vec4(1., .74, .4, pow(clamp(y, 0., 1.), 2.2) * .13); }' });
  const trunk = std('#6b4f3a'), leaf = std('#2f5a44', { roughness: 0.9, flatShading: true }), leaf2 = std('#3f6b48', { roughness: 0.9, flatShading: true }), lamp = std('#232220', { metalness: 0.4, roughness: 0.4 });
  for (let z = 10; z > -LENGTH; z -= 17) for (const s of [-1, 1]) {
    const x = s * (ROAD + 1.2);
    if ((Math.round(z / 17) + (s > 0 ? 1 : 0)) % 2) {
      scene.add(mesh(new THREE.CylinderGeometry(0.18, 0.25, 3), trunk, x, 1.6, z));
      for (const [ax, ay, az, ar] of [[0, 4.4, 0, 1.45], [0.8, 3.9, 0.5, 1], [-0.75, 4, -0.4, 1.05], [0.1, 5.4, -0.2, 0.95]]) { const lf = mesh(new THREE.IcosahedronGeometry(ar, 2), rnd() > 0.5 ? leaf : leaf2, x + ax, ay, z + az); lf.rotation.set(rnd() * 3, rnd() * 3, 0); scene.add(lf); }
    } else {
      scene.add(mesh(new THREE.CylinderGeometry(0.08, 0.1, 6), lamp, x, 3.1, z));
      scene.add(mesh(new THREE.BoxGeometry(1.4, 0.15, 0.3), lamp, x - s * 0.6, 6.1, z));
      { const cone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 5.8, 24, 1, true), coneMat); cone.position.set(x - s * 1.1, 3, z); scene.add(cone); }
      scene.add(mesh(new THREE.SphereGeometry(0.28, 12, 8), glowMat('#ffd28a', 2.4), x - s * 1.1, 5.9, z, false));
    }
  }

  await rest();
  // Vallas con los proyectos
  const loader = new THREE.TextureLoader();
  const boards = [];
  const frameMat = std('#22212b', { roughness: 0.35, metalness: 0.85 });
  // Pantallas con los juegos, anuncios propios y dos proyectos anteriores que cambian en cada visita
  const BE = 'https://www.behance.net/gallery/', CLIPS = [['overprint', '260453947', 'Overprint', '#ff3db8'], ['ossara', '260484853', 'Ossara', '#ff9a4a'], ['baluarte', '260484921', 'Baluarte', '#ffd400'], ['second-sky', '260484991', 'Second Sky', '#7fd1ff'], ['meeting-point', '260448797', 'Meeting Point', '#5ee08a']];
  const link = (id) => projects.find((p) => String(p.id) === id)?.url || BE + id;
  const clip = (k) => { const [file, id, name, color] = CLIPS[k]; return { clip: file, url: link(id), title: name, color, name: `${name}, my game` }; };
  const ad = (k, url, name) => ({ ad: k, url, name });
  let seen = []; try { seen = JSON.parse(localStorage.getItem('city') || '[]'); } catch {}
  const shown = new Set([...projects.slice(0, 8).map((p) => p.name.slice(0, 6)), ...CLIPS.map((c) => c[2].slice(0, 6)), 'Wet In']), pool = projects.slice(8).filter((p) => !shown.has(p.name.slice(0, 6)));
  const pro = pool.map((p) => [Math.random() + (seen.includes(p.id) ? 1 : 0), p]).sort((a, b) => a[0] - b[0]).slice(0, 2).map(([, p]) => ({ cover: p.cover, url: p.url, name: p.name }));
  try { localStorage.setItem('city', JSON.stringify(pro.map((p) => projects.find((o) => o.url === p.url)?.id))); } catch {}
  const list = [clip(0), ad('award', '#awards', 'Two Premio Equinoccio awards'), clip(1), pro[0], ad('door', '#open-door', 'Open Door, 96.7 on the last usability test'), clip(2), clip(3), ad('open', '#contact', 'Open to work. Write to me'), pro[1], clip(4), ad('bots', link('259082025'), 'HireFast, a bot I built in n8n')].filter(Boolean);
  // Cada video se carga y corre solo cuando la cámara está cerca; mientras tanto se ve una imagen fija
  const screens = [];
  function screen(file, color) {
    const video = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'none' }); video.setAttribute('muted', ''); video.setAttribute('playsinline', '');
    const still = loader.load(`/video/city/${file}.jpg`); still.colorSpace = THREE.SRGBColorSpace;
    const film = new THREE.VideoTexture(video); film.colorSpace = THREE.SRGBColorSpace;
    const poster = new THREE.MeshBasicMaterial({ map: still, color }), live = new THREE.MeshBasicMaterial({ map: film, color });
    const s = { video, poster, live, file, z: 0, far: 70, face: null, on: false }; screens.push(s);
    video.addEventListener('timeupdate', () => { if (s.face && s.face.material !== live) s.face.material = live; });
    return s;
  }
  function runScreens(z) {
    for (const s of screens) { const d = z - s.z, near = !calm && active && d > 2 && d < s.far; if (near === s.on) continue; s.on = near; if (near) { if (!s.video.src) s.video.src = `/video/city/${s.file}.mp4`; s.video.play().catch(() => {}); } else s.video.pause(); }
  }
  for (const [i, p] of list.entries()) { await rest();
    const s = i % 2 ? -1 : 1;
    const z = -14 - i * SPACING;
    const group = new THREE.Group();
    group.position.set(s * (ROAD + WALK + 0.5), 0, z);
    group.rotation.y = -s * 0.55;
    const W = p.cover ? 12.4 : 14, H = p.cover ? W * 632 / 808 : p.clip ? W * 9 / 16 : W / 2, LIFT = p.cover ? 7 : 8.2;
    for (const px of [-W / 3, W / 3]) group.add(mesh(new THREE.CylinderGeometry(0.22, 0.22, LIFT), frameMat, px, LIFT / 2, -0.3));
    group.add(mesh(new THREE.BoxGeometry(W + 0.8, H + 0.8, 0.5), frameMat, 0, LIFT + H / 2, -0.2));
    let mat; const scr = p.clip && screen(p.clip, '#e2e2e2');
    if (scr) { mat = scr.poster; scr.z = z; } else { const tex = p.cover ? loader.load(p.cover) : adTex(p.ad); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; mat = new THREE.MeshBasicMaterial({ map: tex, color: p.cover ? '#c4c4c4' : '#d6d6d6' }); }
    const face = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat); if (scr) scr.face = face;
    face.position.set(0, LIFT + H / 2, 0.06);
    face.userData = { project: p, group };
    face.userData.live = true; group.add(face);
    if (!p.ad) { const neon = new THREE.Mesh(new THREE.BoxGeometry(W + 1.2, 0.15, 0.15), glowMat(p.color || ['#21c55e', '#ff3db8', '#2f6bff', '#ffd400'][i % 4], 2.6)); neon.position.set(0, LIFT - 0.3, 0.3); group.add(neon); }
    // Marquesina con el nombre del juego, montada encima de la pantalla
    if (p.clip) { const sign = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.72, W * 0.09), new THREE.MeshBasicMaterial({ map: titleTex(p.title, p.color) })); sign.position.set(0, LIFT + H + 1.12, 0.12); sign.userData.live = true; group.add(sign, mesh(new THREE.BoxGeometry(W * 0.72 + 0.3, W * 0.09 + 0.3, 0.3), frameMat, 0, LIFT + H + 1.12, -0.05)); }
    // Los anuncios llevan pasarela con baranda y reflectores que los alumbran desde abajo
    if (p.ad) {
      group.add(mesh(new THREE.BoxGeometry(W + 0.8, 0.12, 1.5), frameMat, 0, LIFT - 0.75, 0.75));
      for (const y of [0.05, 0.5]) group.add(mesh(new THREE.BoxGeometry(W + 0.8, 0.05, 0.05), frameMat, 0, LIFT - 0.65 + y, 1.48, false));
      for (let k = 0; k <= 8; k++) group.add(mesh(new THREE.BoxGeometry(0.05, 0.55, 0.05), frameMat, (k / 8 - 0.5) * (W + 0.7), LIFT - 0.4, 1.48, false));
      for (const px of [-W / 3, 0, W / 3]) { group.add(mesh(new THREE.BoxGeometry(0.5, 0.26, 0.34), frameMat, px, LIFT - 0.5, 1.2, false)); group.add(mesh(new THREE.BoxGeometry(0.4, 0.05, 0.24), glowMat('#fff0cc', 3), px, LIFT - 0.35, 1.18, false)); }
    }
    // Lámparas sobre la valla
    if (p.cover) for (const px of [-W / 3, 0, W / 3]) group.add(mesh(new THREE.BoxGeometry(0.2, 0.2, 1.2), frameMat, px, LIFT + H + 0.5, 0.4, false));
    bake(group); scene.add(group);
    boards.push(face);
  }

  // Pantalla gigante al final de la avenida: Wet Ink, el corto animado
  const end = screen('wet-ink', '#e2e2e2'); end.far = 130; end.z = 16 - LENGTH - 34;
  const big = new THREE.Mesh(new THREE.PlaneGeometry(26, 26 * 9 / 16), end.poster); end.face = big;
  big.userData.project = { url: link('260486039'), name: 'Wet Ink, my animated short' }; boards.push(big);
  { const sign = new THREE.Mesh(new THREE.PlaneGeometry(17, 2.1), new THREE.MeshBasicMaterial({ map: titleTex('Wet Ink, an animated short', '#ff3db8') })); sign.position.set(0, 25.6, 16 - LENGTH - 33.9); sign.userData.live = true; scene.add(sign, mesh(new THREE.BoxGeometry(17.5, 2.5, 0.5), frameMat, 0, 25.6, 16 - LENGTH - 34.3)); }
  big.userData.live = true; big.position.set(0, 16, 16 - LENGTH - 34); scene.add(big);
  scene.add(mesh(new THREE.BoxGeometry(27.5, 26 * 9 / 16 + 1.5, 0.6), frameMat, 0, 16, 16 - LENGTH - 34.4));
  for (const px of [-8, 8]) scene.add(mesh(new THREE.BoxGeometry(0.6, 15, 0.6), frameMat, px, 7.5, 16 - LENGTH - 34.4));

  await rest(); await bake(scene, true); await rest();

  // Avioneta con un aviso de tela: cruza el cielo por detrás de los edificios
  const plane = createPlane(); scene.add(plane.group);

  // Gente caminando: cinco mallas instanciadas para todos
  const N = small ? 26 : 44, people = [];
  const inst = (geo, n, rough = 0.8) => { const m = new THREE.InstancedMesh(geo, std('#ffffff', { roughness: rough }), n); m.frustumCulled = false; scene.add(m); return m; };
  const limb = (r0, r1, len) => new THREE.CapsuleGeometry(r0, len, 4, 10).scale(1, 1, r1 / r0).translate(0, -len / 2, 0);
  const P = { body: inst(new THREE.CapsuleGeometry(0.27, 0.5, 6, 14).scale(1, 1, 0.72), N), coat: inst(new THREE.CylinderGeometry(0.27, 0.33, 0.42, 14, 1).scale(1, 1, 0.74), N), head: inst(new THREE.SphereGeometry(0.17, 18, 14).scale(0.92, 1.14, 1), N, 0.55), hair: inst(new THREE.SphereGeometry(0.185, 16, 10, 0, 7, 0, 1.75).scale(0.95, 1.08, 1.04), N), leg: inst(limb(0.1, 0.11, 0.78), N * 2), arm: inst(limb(0.075, 0.08, 0.58), N * 2), shoe: inst(new THREE.CapsuleGeometry(0.075, 0.16, 4, 8).rotateX(Math.PI / 2), N * 2) };
  const SKIN = ['#f1c9a5', '#d9a47a', '#a8734a', '#6b4429'], TOP = ['#2347e8', '#b3201f', '#1f7a48', '#d9a520', '#1b1a22', '#cfc8ba', '#c2557f', '#5a36a8'], LEG = ['#1d1c26', '#2f3d63', '#7d6f5a'], HAIR = ['#15100e', '#3a2316', '#6b4423', '#0f0f14'];
  const col = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const side = i % 2 ? 1 : -1, dir = rnd() > 0.5 ? 1 : -1;
    people.push({ x: side * (ROAD + 0.9 + rnd() * (WALK - 1.8)), z: 20 - rnd() * (LENGTH + 40), dir, speed: 1 + rnd() * 0.7, phase: rnd() * 6, k: 0.94 + rnd() * 0.16 });
    P.body.setColorAt(i, col.set(TOP[i % 8])); P.coat.setColorAt(i, col.set(rnd() > 0.5 ? TOP[i % 8] : LEG[i % 3])); P.head.setColorAt(i, col.set(SKIN[Math.floor(rnd() * 4)])); P.hair.setColorAt(i, col.set(HAIR[Math.floor(rnd() * 4)]));
    for (const j of [0, 1]) { P.leg.setColorAt(i * 2 + j, col.set(LEG[i % 3])); P.arm.setColorAt(i * 2 + j, col.set(TOP[i % 8])); P.shoe.setColorAt(i * 2 + j, col.set(i % 3 ? '#e9e4da' : '#17161c')); }
  }
  const base = new THREE.Matrix4(), part = new THREE.Matrix4(), out = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), E3 = new THREE.Euler();
  const setPart = (m, i, x, y, z, rx) => { m.setMatrixAt(i, out.multiplyMatrices(base, part.compose(V.set(x, y, z), Q.setFromEuler(E3.set(rx, 0, 0)), S1))); };
  function walk(t, dt) {
    people.forEach((h, i) => {
      h.z += h.dir * h.speed * dt; if (h.z > 30) h.z -= LENGTH + 60; if (h.z < -LENGTH - 30) h.z += LENGTH + 60;
      const a = t * h.speed * 4.6 + h.phase, sw = Math.sin(a) * 0.52;
      base.compose(V.set(h.x, 0.25 + Math.abs(Math.cos(a)) * 0.035, h.z), Q.setFromEuler(E3.set(0, h.dir > 0 ? 0 : Math.PI, 0)), new THREE.Vector3(h.k, h.k, h.k));
      setPart(P.body, i, 0, 1.28, 0, 0.04); setPart(P.coat, i, 0, 0.93, 0, 0); setPart(P.head, i, 0, 1.83, 0.02, 0); setPart(P.hair, i, 0, 1.86, -0.015, -0.25);
      for (const j of [0, 1]) { const d = j ? -1 : 1, r = sw * d; setPart(P.leg, i * 2 + j, d * 0.115, 0.86, 0, -r); setPart(P.shoe, i * 2 + j, d * 0.115, 0.86 - Math.cos(r) * 0.8, Math.sin(r) * 0.8 + 0.05, 0); setPart(P.arm, i * 2 + j, d * 0.33, 1.5, 0, r * 0.85); }
    });
    for (const k in P) P[k].instanceMatrix.needsUpdate = true;
  }

  await rest();
  // Carros
  const cars = [], dirZ = (d) => d * 2.17;
  const carColors = ['#e3171f', '#f6f2ea', '#2347e8', '#ffd400', '#121110', '#21c55e'];
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 24).rotateZ(Math.PI / 2), rimGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.32, 10).rotateZ(Math.PI / 2);
  const wheelMat = std('#0d0d10', { roughness: 0.8 }), rimMat = std('#c9ccd4', { roughness: 0.2, metalness: 1 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#0a0d16', roughness: 0.04, metalness: 0, clearcoat: 1, envMapIntensity: 2.4 });
  const head = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff2d6').multiplyScalar(3) }), tail = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff1a2a').multiplyScalar(2.6) });
  // perfil lateral de sedán extruido con bisel: carrocería y cabina con curvas de verdad
  const side = (pts, width, bevel) => { const sh = new THREE.Shape(); pts.forEach((p, i) => (i ? (p.length > 2 ? sh.quadraticCurveTo(p[0], p[1], p[2], p[3]) : sh.lineTo(p[0], p[1])) : sh.moveTo(p[0], p[1]))); const g = new THREE.ExtrudeGeometry(sh, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 10 }); g.translate(0, 0, -(width - bevel * 2) / 2); g.rotateY(-Math.PI / 2); return g; };
  const bodyCar = side([[-2.02, 0.42], [-2.1, 0.8, -1.95, 0.95], [-1.4, 1.02], [1.05, 1.02], [1.85, 0.95, 2.02, 0.74], [2.06, 0.42]], 1.9, 0.12);
  const cabin = side([[-1.55, 1.02], [-1.15, 1.6, -0.72, 1.62], [0.25, 1.62], [0.6, 1.6, 1.12, 1.02]], 1.62, 0.1);
  const roofGeo = side([[-0.98, 1.6], [-0.9, 1.69, -0.68, 1.7], [0.22, 1.7], [0.38, 1.69, 0.44, 1.6]], 1.5, 0.06);
  const blobGeo = new THREE.PlaneGeometry(3, 5.6).rotateX(-Math.PI / 2).translate(0, 0.02, 0), blobMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; void main(){ gl_FragColor = vec4(0., 0., .02, .85 * smoothstep(.5, .18, length(v))); }' });
  const beamMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; void main(){ float a = smoothstep(.5, .0, abs(v.x - .5)) * pow(clamp(1. - v.y, 0., 1.), 1.6); gl_FragColor = vec4(1., .9, .7, a * .34); }' });
  const beamGeo = new THREE.PlaneGeometry(3.4, 8).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, 0.03, 6);
  for (let i = 0; i < (small ? 6 : 10); i++) {
    const car = new THREE.Group();
    const paint = new THREE.MeshPhysicalMaterial({ color: carColors[i % carColors.length], roughness: 0.32, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.8 });
    car.add(mesh(bodyCar, paint), mesh(cabin, glass), mesh(roofGeo, paint, 0, 0, 0, false));
    for (const [x, z] of [[-0.86, 1.28], [0.86, 1.28], [-0.86, -1.28], [0.86, -1.28]]) car.add(mesh(wheelGeo, wheelMat, x, 0.42, z, false), mesh(rimGeo, rimMat, x, 0.42, z, false));
    for (const x of [-0.62, 0.62]) { const a = mesh(box, head, x, 0.74, dirZ(1), false); a.scale.set(0.42, 0.13, 0.1); const b = mesh(box, tail, x, 0.82, dirZ(-1), false); b.scale.set(0.5, 0.1, 0.08); car.add(a, b); }
    bake(car); { const sh = new THREE.Mesh(blobGeo, blobMat); car.add(sh); }
    car.add(new THREE.Mesh(beamGeo, beamMat));
    const dir = i % 2 ? 1 : -1;
    car.position.set(dir > 0 ? -3.4 : 3.4, 0, 20 - rnd() * (LENGTH + 40));
    // el frente del modelo mira a +z
    car.rotation.y = dir > 0 ? 0 : Math.PI;
    cars.push({ car, dir, speed: 7 + rnd() * 6 });
    scene.add(car);
  }

  // Cámara, puntero y clic
  let q = 0, qs = 0, active = false, mx = 0, my = 0;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(9, 9);
  let hovered = null;
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    mx = ndc.x; my = ndc.y;
  });
  canvas.addEventListener('pointerleave', () => ndc.set(9, 9));
  canvas.addEventListener('click', () => { if (hovered?.userData.project.url) { const u = hovered.userData.project.url; if (u.startsWith('#')) location.hash = u; else window.open(u, '_blank', 'noopener'); } });

  // Resplandor de cine en escritorio; en celular se dibuja directo para cuidar la batería
  let composer = null;
  if (!small && !lite) {
    composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 2 }));
    composer.setPixelRatio(renderer.getPixelRatio()); composer.addPass(new RenderPass(scene, camera)); const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.55, 0.86), full = bloom.setSize.bind(bloom); bloom.setSize = (w, h) => full(w / 2, h / 2); composer.addPass(bloom); composer.addPass(new OutputPass());
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setPixelRatio(ratioFor() * cut); composer?.setPixelRatio(renderer.getPixelRatio()); renderer.setSize(w, h, false); composer?.setSize(w, h);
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

    sky.position.z = z; beacons.forEach((b, i) => (b.visible = (t * 0.7 + i * 0.37) % 1 < 0.55));
    walk(t, dt); plane.fly(t, z); if (small) plane.group.visible = qs > 0.075; runScreens(z);
    for (const c of cars) {
      c.car.position.z += c.dir * c.speed * dt;
      if (c.car.position.z > 30) c.car.position.z -= LENGTH + 60;
      if (c.car.position.z < -LENGTH - 30) c.car.position.z += LENGTH + 60;
    }

    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(boards)[0]?.object || null;
    if (hit !== hovered) {
      hovered?.userData.group?.scale.setScalar(1);
      hovered = hit;
      canvas.style.cursor = hit ? 'pointer' : '';
      canvas.classList.toggle('hot', !!hit);
      label.hidden = !hit;
      if (hit) label.innerHTML = `${escapeHtml(hit.userData.project.name)}`;
    }
    if (hovered) {
      hovered.userData.group?.scale.lerp(v.set(1.06, 1.06, 1.06), 0.2);
      hovered.getWorldPosition(v); v.y += 5.5; v.project(camera);
      label.style.left = `${(v.x * 0.5 + 0.5) * canvas.clientWidth}px`;
      label.style.top = `${(-v.y * 0.5 + 0.5) * canvas.clientHeight}px`;
    }
    (composer ? composer.render() : renderer.render(scene, camera));
  }
  // Si el equipo no da, baja la resolución por pasos y luego apaga el resplandor
  let slow = 0, lastT = 0, step = 0, warm = 0, ready = false;
  // el reflejo del piso usa otra versión de los shaders: se preparan las dos antes de mostrar
  renderer.setRenderTarget(road.getRenderTarget()); const c1 = renderer.compileAsync(scene, camera).catch(() => {}); renderer.setRenderTarget(null);
  await rest(); const c2 = renderer.compileAsync(scene, camera).catch(() => {});
  // Las texturas se suben de a una antes de mostrar la calle, no todas en el primer cuadro
  const warmed = Promise.all([c1, c2]).then(async () => {
    const tex = new Set(); scene.traverse((o) => [].concat(o.material || []).forEach((m) => { for (const v of Object.values(m)) if (v?.isTexture && !v.isVideoTexture && !v.isRenderTargetTexture) tex.add(v); }));
    for (const t of tex) if (t.image && (t.image.complete ?? true)) { renderer.initTexture(t); await rest(); }
    ready = true;
  });
  const ratios = [0.82, 0.68];
  function tune(now) {
    const ms = now - lastT; lastT = now; if (ms > 400 || warm++ < 15) return;
    slow += ((ms > 42 ? 1 : 0) - slow) * 0.1;
    if (slow > 0.75 && step < ratios.length && document.hasFocus()) { cut = ratios[step]; resize(); step++; slow = 0; }
  }
  { const reflect = road.onBeforeRender; let n = 0; road.onBeforeRender = (...a) => { if (n++ % (small || lite ? 3 : 2) === 0) reflect.apply(road, a); }; }
  renderer.setAnimationLoop((now) => { if (active && ready && (!lite || now - lastT > 28)) { render(); tune(now); } });

  return {
    ready: warmed,
    progress(p, visible) {
      q = p;
      if (visible && !active) clock.getDelta();
      const was = active; active = visible; if (was && !visible) runScreens(1e6);
    },
  };
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
