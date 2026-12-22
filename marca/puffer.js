// Tela acolchada: infla letras de verdad (ecuación de Poisson), cose los baffles y hornea
// color, normales y rugosidad en la GPU. La usan la chaqueta de entrada y el logo del pie.
import * as THREE from 'three';

// ---------- Inflado ----------
// Resuelve ∇²u = -1 dentro de la máscara; √(2u) es el perfil de un globo.
function poisson(mask, w, h) {
  const u = new Float32Array(w * h);
  if (w > 56 && h > 56) {
    const cw = w >> 1, ch = h >> 1, cm = new Float32Array(cw * ch);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const i = y * 2 * w + x * 2;
      cm[y * cw + x] = (mask[i] + mask[i + 1] + mask[i + w] + mask[i + w + 1]) / 4;
    }
    const c = poisson(cm, cw, ch);
    for (let y = 0; y < h; y++) {
      const fy = Math.min(Math.max((y - 0.5) / 2, 0), ch - 1.001), y0 = fy | 0, ty = fy - y0, y1 = Math.min(y0 + 1, ch - 1);
      for (let x = 0; x < w; x++) {
        if (mask[y * w + x] < 0.5) continue;
        const fx = Math.min(Math.max((x - 0.5) / 2, 0), cw - 1.001), x0 = fx | 0, tx = fx - x0, x1 = Math.min(x0 + 1, cw - 1);
        u[y * w + x] = 4 * ((c[y0 * cw + x0] * (1 - tx) + c[y0 * cw + x1] * tx) * (1 - ty) + (c[y1 * cw + x0] * (1 - tx) + c[y1 * cw + x1] * tx) * ty);
      }
    }
  }
  const n = w > 56 && h > 56 ? 14 : 120, om = 1.5;
  for (let k = 0; k < n; k++) for (let c = 0; c < 2; c++)
    for (let y = 1; y < h - 1; y++) for (let x = 1 + ((y + c) & 1), i = y * w + x; x < w - 1; x += 2, i += 2)
      if (mask[i] >= 0.5) u[i] += om * ((u[i - 1] + u[i + 1] + u[i - w] + u[i + w] + 1) / 4 - u[i]);
  return u;
}

// Distancia exacta al borde de la letra (Felzenszwalb), en píxeles.
function distance(mask, w, h) {
  const INF = 1e9, d = new Float32Array(w * h), m = Math.max(w, h);
  const f = new Float32Array(m), v = new Int32Array(m), z = new Float32Array(m + 1);
  const pass = (n, get, set) => {
    for (let q = 0; q < n; q++) f[q] = get(q);
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < n; q++) {
      let s;
      do { const r = v[k]; s = (f[q] + q * q - (f[r] + r * r)) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1);
      k++; v[k] = q; z[k] = s; z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; set(q, (q - v[k]) * (q - v[k]) + f[v[k]]); }
  };
  for (let i = 0; i < d.length; i++) d[i] = mask[i] >= 0.5 ? 0 : 1e6;
  for (let x = 0; x < w; x++) pass(h, (y) => d[y * w + x], (y, val) => { d[y * w + x] = val; });
  for (let y = 0; y < h; y++) pass(w, (x) => d[y * w + x], (x, val) => { d[y * w + x] = val; });
  for (let i = 0; i < d.length; i++) d[i] = Math.sqrt(d[i]);
  return d;
}

export function inflate(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = ctx.strokeStyle = '#fff'; ctx.lineJoin = ctx.lineCap = 'round';
  draw(ctx);
  const px = ctx.getImageData(0, 0, w, h).data, mask = new Float32Array(w * h);
  for (let i = 0; i < mask.length; i++) mask[i] = px[i * 4 + 3] / 255;
  const u = poisson(mask, w, h), d = distance(mask, w, h), out = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = (h - 1 - y) * w + x, b = (y * w + x) * 4;
    out[b] = u[a]; out[b + 1] = d[a]; out[b + 2] = mask[a]; out[b + 3] = 1;
  }
  const t = new THREE.DataTexture(out, w, h, THREE.RGBAFormat, THREE.FloatType);
  t.needsUpdate = true;
  return t;
}

// ---------- Horneado ----------
const FABRIC = /* glsl */ `
precision highp float;
uniform sampler2D uInk; uniform vec2 uInkSize, uSize; uniform float uPitch, uZip, uTape, uDepth, uPillow;
varying vec2 vUv;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
vec4 cubic(float v){ vec4 n = vec4(1.,2.,3.,4.) - v; vec4 s = n*n*n; float x = s.x, y = s.y - 4.*s.x, z = s.z - 4.*s.y + 6.*s.x; return vec4(x, y, z, 6. - x - y - z) / 6.; }
vec4 ink(vec2 p){
  vec2 c = (p / uSize + .5) * uInkSize - .5, f = fract(c); ivec2 b = ivec2(floor(c)), m = ivec2(uInkSize) - 1;
  vec4 wx = cubic(f.x), wy = cubic(f.y), r = vec4(0);
  for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) r += texelFetch(uInk, clamp(b + ivec2(i-1, j-1), ivec2(0), m), 0) * wx[i] * wy[j];
  float k = uSize.x / uInkSize.x; r.x *= k*k; r.y *= k; return r;
}
struct Cloth { float h; float seam; float puff; };
Cloth cloth(vec2 p){
  float side = uZip < .5 ? 3.7 : p.x < 0. ? 3.7 : 9.1, ax = uZip < .5 ? p.x + uSize.x*.5 : abs(p.x);
  float sag = .055*sin(ax*1.55 + side) - .05*ax*uZip + .05*(noise(vec2(p.x*1.3 + side, p.y*.8)) - .5);
  float v = (p.y + sag) / uPitch, id = floor(v), t = fract(v), s = min(t, 1.-t);
  float puff = pow(max(4.*t*(1.-t), 0.), .5);
  float amp = .85 + .4*noise(vec2(p.x*1.8 + id*5.3, id*3.1 + side));
  float pucker = (noise(vec2(p.x*17. + id*11., s*3. + side)) - .5) * exp(-s*6.) * smoothstep(0., .05, s);
  pucker += .5*(noise(vec2(p.x*39. + id*7., s*4.)) - .5) * exp(-s*11.) * smoothstep(0., .04, s);
  float fold = noise(vec2(p.x*3.4 + id*2.7, v*2.6 + side)) - .5;
  float wave = noise(vec2(p.x*1.5 + id*4.1, v*3.2 + side*2. + .8*noise(vec2(p.x*2.3, id)))) - .5;
  float h = uPitch * (.3*puff*amp + .17*pucker + .07*fold*puff + .13*wave*puff);
  float seam = 1. - smoothstep(0., .05, s);
  if (uZip > .5) { float e = clamp((ax - uTape) / .13, 0., 1.); h *= mix(.12, 1., sqrt(e*(2.-e))); }
  if (uPillow > 0.) { vec2 q = abs(p) - uSize*.5 + uPillow; float d = uPillow - length(max(q, 0.)) - min(max(q.x, q.y), 0.); float e = clamp(d/.3, 0., 1.); e = sqrt(e*(2.-e)); h = h*e + .16*e; puff *= smoothstep(0., .1, d); }
  return Cloth(h, seam, puff);
}
float letterH(vec4 k){ return sqrt(2.*max(k.x, 0.) + 2e-5) - sqrt(2e-5); }
vec4 field(vec2 p){
  vec4 k = ink(p); Cloth c = cloth(p); float ax = abs(p.x);
  float L = uDepth * letterH(k);
  // arrugas donde la costura aprieta el globo
  float near = exp(-L*26.) * smoothstep(.0, .02, L);
  L += near * .005 * (noise(p*26.) - .5) * 2.;
  L += .0045 * (noise(p*vec2(5.,4.)) - .5) * smoothstep(.02,.06,L);
  float d = k.y, LL = letterH(k);
  float fab = c.h * mix(.1, 1., smoothstep(.012, .085, d)) + .017*exp(-pow((d-.034)/.014, 2.));
  float h = fab * (1. - smoothstep(.3,.7,k.z)) + L;
  h += .00006 * (noise(p*vec2(420.,420.)) - .5) * step(k.z, .5);
  if (uZip > .5) {
    float tape = 1. - smoothstep(uTape - .004, uTape + .004, ax);
    float rib = .0011*sin((p.y + ax*.9)*420.);
    h = mix(h, .004 + rib, tape);
    float st = smoothstep(.0045, .001, abs(ax - uTape - .016)) * smoothstep(.12, .3, abs(fract(p.y/.034) - .5)+.0);
    h += .006*st;
  }
  return vec4(h, c.puff, LL - d, k.z);
}
void main(){ gl_FragColor = field((vUv - .5) * uSize); }
`;
// Los pases ligeros leen el campo ya calculado: compilar una sola vez el shader pesado
const READ = /* glsl */ `
precision highp float;
uniform sampler2D uField; uniform vec2 uSize; uniform float uZip, uTape, uFat;
uniform vec3 uCloth, uClothDeep, uLetter, uRim, uTapeCol, uThread;
varying vec2 vUv;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec4 at(int x, int y){ ivec2 m = textureSize(uField, 0) - 1; return texelFetch(uField, clamp(ivec2(gl_FragCoord.xy) + ivec2(x, y), ivec2(0), m), 0); }
`;
const PASS_NORMAL = READ + /* glsl */ `
void main(){ float e = uSize.x / float(textureSize(uField, 0).x);
  gl_FragColor = vec4(normalize(vec3(at(-1,0).x - at(1,0).x, at(0,-1).x - at(0,1).x, 2.*e)) * .5 + .5, 1.); }`;
const PASS_COLOR = READ + /* glsl */ `
void main(){ vec2 p = (vUv - .5) * uSize; vec4 f = at(0,0); float ax = abs(p.x), L = max(f.z, 0.) * uFat, d = max(-f.z, 0.), m = smoothstep(.35,.65,f.w), e = uSize.x / float(textureSize(uField, 0).x);
  vec3 col = mix(uClothDeep, uCloth, smoothstep(.0, .75, f.y));
  col = mix(col, uClothDeep*.75, 1. - smoothstep(0., .03, d));
  col *= .97 + .06*hash(gl_FragCoord.xy);
  vec2 g = vec2(max(at(2,0).z,0.) - max(at(-2,0).z,0.), max(at(0,2).z,0.) - max(at(0,-2).z,0.)) / (4.*e);
  float under = smoothstep(-.35, 1.3, g.y - .25*g.x), rim = 1. - smoothstep(0., .05, L);
  col = mix(col, mix(uLetter, uRim, clamp(under*.85 + rim*.55, 0., .92)), m);
  if (uZip > .5) {
    float tape = 1. - smoothstep(uTape - .003, uTape + .003, ax);
    col = mix(col, uTapeCol * (.86 + .14*sin((p.y + ax*.9)*420.)), tape);
    col = mix(col, uThread, smoothstep(.0045, .003, abs(ax - uTape - .016)) * step(.2, abs(fract(p.y/.034) - .5)));
  }
  gl_FragColor = vec4(col, 1.); }`;
const PASS_ORM = READ + /* glsl */ `
void main(){ vec2 p = (vUv - .5) * uSize; vec4 f = at(0,0); float ax = abs(p.x), L = max(f.z, 0.) * uFat, d = max(-f.z, 0.), m = smoothstep(.35,.65,f.w);
  float ao = mix(.35, 1., smoothstep(0., .8, f.y)) * mix(.45, 1., smoothstep(0., .05, d));
  ao = mix(ao, mix(.5, 1., smoothstep(0., .05, L)), m);
  float r = mix(.4, .24, m);
  if (uZip > .5) { float tape = 1. - smoothstep(uTape - .003, uTape + .003, ax); r = mix(r, .85, tape); ao = mix(ao, smoothstep(-.02,.05,ax), tape); }
  gl_FragColor = vec4(ao, r, 0., 1.); }`;

export const PALETTE = { cloth: '#0c9f47', clothDeep: '#04622b', letter: '#e4d9cf', rim: '#5a55e0', tape: '#ff6a13', thread: '#ffd9b0' };

export function bake(renderer, { ink, size, texWidth, pitch = 0.3, zip = false, tape = 0.05, depth = 0.8, pillow = 0, colors = PALETTE }) {
  const max = Math.min(renderer.capabilities.maxTextureSize, 4096);
  const w = Math.min(texWidth, max, Math.round(max * size.x / size.y)), h = Math.round(w * size.y / size.x);
  const lin = (c) => new THREE.Color(c);
  const uniforms = {
    uInk: { value: ink }, uInkSize: { value: new THREE.Vector2(ink.image.width, ink.image.height) }, uSize: { value: size },
    uPitch: { value: pitch }, uZip: { value: zip ? 1 : 0 }, uTape: { value: tape }, uDepth: { value: depth }, uPillow: { value: pillow },
    uCloth: { value: lin(colors.cloth) }, uClothDeep: { value: lin(colors.clothDeep) }, uLetter: { value: lin(colors.letter) },
    uRim: { value: lin(colors.rim) }, uTapeCol: { value: lin(colors.tape) }, uThread: { value: lin(colors.thread) },
  };
  // grosor típico de las letras, para que la sombra fría sea proporcional a su tamaño
  let top = 0; const px = ink.image.data; for (let i = 0; i < px.length; i += 16) if (px[i] > top) top = px[i];
  uniforms.uFat = { value: top ? 0.085 / (depth * Math.sqrt(2 * top) * size.x / ink.image.width) * depth : 1 }; uniforms.uField = { value: null };
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const run = (fragmentShader, type, colorSpace, mips = true) => {
    const rt = new THREE.WebGLRenderTarget(w, h, { type, colorSpace, depthBuffer: false, generateMipmaps: mips, minFilter: mips ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter, magFilter: mips ? THREE.LinearFilter : THREE.NearestFilter, anisotropy: mips ? 4 : 1 });
    quad.material = new THREE.ShaderMaterial({ uniforms, fragmentShader, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', depthTest: false, toneMapped: false });
    renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); quad.material.dispose();
    return rt;
  };
  const field = run(FABRIC, renderer.extensions.has('EXT_color_buffer_float') ? THREE.FloatType : THREE.HalfFloatType, THREE.NoColorSpace, false);
  uniforms.uField.value = field.texture;
  const rts = [run(PASS_COLOR, THREE.UnsignedByteType, THREE.SRGBColorSpace), run(PASS_NORMAL, THREE.HalfFloatType, THREE.NoColorSpace), run(PASS_ORM, THREE.UnsignedByteType, THREE.NoColorSpace)];
  quad.geometry.dispose(); ink.dispose(); field.dispose();
  return { map: rts[0].texture, normalMap: rts[1].texture, orm: rts[2].texture, dispose: () => rts.forEach((r) => r.dispose()) };
}

export function pufferMaterial(tex) {
  return new THREE.MeshPhysicalMaterial({
    map: tex.map, normalMap: tex.normalMap, roughnessMap: tex.orm, aoMap: tex.orm, roughness: 1, metalness: 0,
    clearcoat: 1, clearcoatRoughness: 0.09, clearcoatNormalMap: tex.normalMap, envMapIntensity: 1,
  });
}

// ---------- Estudio de luz: softboxes alargados para brillos de nailon ----------
export function studio(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0.13, 0.13, 0.16);
  const box = (w, h, x, y, z, i, c = '#ffffff') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  box(16, 2, 0, 7, 5, 11); box(11, 0.55, 1.5, 3.6, 8, 12); box(1.1, 1.1, -3.4, 2.6, 8, 9); box(2, 7, -8, 2, 4, 5, '#fff1dc'); box(1.6, 6, 8, 1, 4, 4, '#dfe6ff');
  box(14, 1.6, 0, -7, 4, 2.6, '#a9b8ff'); box(9, 9, 0, 0, -9, 0.4);
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(s, 0.01); pm.dispose();
  s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return rt;
}

export function makeRenderer(canvas, dpr = 2) {
  const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, dpr)); r.setClearColor(0, 0);
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1;
  return r;
}

// ---------- Letrero inflado (pie de página) ----------
export async function createSign(canvas, { text, font }) {
  await document.fonts.load(font(40), text);
  const renderer = makeRenderer(canvas, 1.75), env = studio(renderer), scene = new THREE.Scene();
  scene.environment = env.texture;
  const light = new THREE.DirectionalLight('#fff4e2', 1.6); light.position.set(-1.5, 3, 3); scene.add(light);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10); cam.position.z = 5;
  let tex, mesh, wide = 0, raf = 0, seen = false, tx = 0, ty = 0, cx = 0, cy = 0;
  const build = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || Math.abs(w - wide) < 2) return; wide = w;
    renderer.setSize(w, h, false);
    const size = new THREE.Vector2(2 * w / h, 2), iw = Math.min(1400, Math.round(w * 1.2)), ih = Math.round(iw * h / w);
    const ink = inflate(iw, ih, (c) => {
      c.font = font(100); let m = c.measureText(text);
      const inkW = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, inkH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
      const k = Math.min(iw * 0.93 / inkW, ih * 0.84 / inkH);
      c.translate(iw / 2, ih / 2); c.scale(k, k); c.translate(-inkW / 2 + m.actualBoundingBoxLeft, m.actualBoundingBoxAscent - inkH / 2);
      c.lineWidth = 1.5; c.fillText(text, 0, 0); c.strokeText(text, 0, 0);
    });
    tex?.dispose(); mesh?.material.dispose(); mesh?.geometry.dispose(); if (mesh) scene.remove(mesh);
    tex = bake(renderer, { ink, size, texWidth: Math.min(2048, Math.round(w * renderer.getPixelRatio())), pitch: w < 700 ? 0.5 : 0.36, depth: 0.7 });
    mesh = new THREE.Mesh(new THREE.PlaneGeometry(size.x, size.y), pufferMaterial(tex)); scene.add(mesh);
    cam.left = -size.x / 2; cam.right = size.x / 2; cam.updateProjectionMatrix();
  };
  const draw = () => { raf = 0; cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08; scene.environmentRotation.set(cy * 0.5, cx * 0.7, 0); renderer.render(scene, cam); if (seen && Math.abs(tx - cx) + Math.abs(ty - cy) > 0.002) raf = requestAnimationFrame(draw); };
  const kick = () => { if (!raf && seen) raf = requestAnimationFrame(draw); };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; kick(); }).observe(canvas);
  addEventListener('pointermove', (e) => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; kick(); }, { passive: true });
  addEventListener('scroll', () => { ty = Math.sin(scrollY / 260); kick(); }, { passive: true });
  let t; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => { build(); kick(); }, 200); }).observe(canvas);
  build(); renderer.render(scene, cam);
}
