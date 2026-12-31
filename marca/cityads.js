// Vallas publicitarias propias, marquesinas y la avioneta con aviso de la ciudad de noche
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const DISP = '"Bricolage Grotesque", sans-serif', SANS = '"Inter Tight", sans-serif';
const paint = (w, h, draw) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const fit = (x, text, size, max, weight = 800, family = DISP) => { do { x.font = `${weight} ${size}px ${family}`; size -= 4; } while (x.measureText(text).width > max && size > 12); };
const shape = (x, pts, color) => { x.fillStyle = color; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); };

const ADS = {
  // Dos medallas grandes que se salen del borde
  award(x, W, H) {
    x.fillStyle = '#ffc400'; x.fillRect(0, 0, W, H);
    const medal = (cx, cy, r, disc, ink, year) => {
      shape(x, [[cx - r * 0.62, cy - r * 0.3], [cx - r * 1.05, -40], [cx - r * 0.3, -40], [cx + r * 0.1, cy - r * 0.6]], '#d4230f'); shape(x, [[cx + r * 0.62, cy - r * 0.3], [cx + r * 1.05, -40], [cx + r * 0.3, -40], [cx - r * 0.1, cy - r * 0.6]], '#a3160a');
      x.fillStyle = disc; x.beginPath(); for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2, k = i % 2 ? r : r * 0.93; x.lineTo(cx + Math.cos(a) * k, cy + Math.sin(a) * k); } x.fill();
      x.lineWidth = 7; x.strokeStyle = ink; x.beginPath(); x.arc(cx, cy, r * 0.78, 0, 7); x.stroke();
      x.fillStyle = ink; x.textAlign = 'center'; x.font = `800 ${r * 0.56}px ${DISP}`; x.fillText(year, cx, cy + r * 0.2);
    };
    medal(925, 430, 172, '#fff6d8', '#16130f', '2025'); medal(1238, 330, 172, '#16130f', '#ffc400', '2026');
    x.fillStyle = '#16130f'; x.textAlign = 'left'; x.font = `800 172px ${DISP}`; x.fillText('Two', 70, 230); x.fillText('awards', 70, 385);
    x.font = `600 46px ${SANS}`; x.fillText('Premio Equinoccio', 76, 490); x.fillText('Best Visual Design', 76, 552); x.fillText('Best Audiovisual Design', 76, 614);
  },
  // Una puerta que se abre y deja salir la luz con el puntaje
  door(x, W, H) {
    x.fillStyle = '#d64a22'; x.fillRect(0, 0, W, H);
    const g = x.createLinearGradient(980, 0, 300, 0); g.addColorStop(0, '#ffe9a8'); g.addColorStop(1, 'rgba(255,190,110,.15)'); x.fillStyle = g; x.beginPath(); x.moveTo(990, 60); x.lineTo(990, 640); x.lineTo(0, 700); x.lineTo(0, 250); x.fill();
    x.fillStyle = '#ffe9a8'; x.fillRect(990, 60, 330, 580); x.strokeStyle = '#4a1406'; x.lineWidth = 20; x.strokeRect(990, 60, 330, 580);
    shape(x, [[1320, 60], [1392, 14], [1392, 694], [1320, 640]], '#1a3fd0'); shape(x, [[1334, 110], [1378, 82], [1378, 300], [1334, 308]], '#3b60ee'); shape(x, [[1334, 360], [1378, 354], [1378, 612], [1334, 582]], '#3b60ee');
    x.fillStyle = '#ffc21a'; x.beginPath(); x.arc(1336, 335, 13, 0, 7); x.fill();
    x.fillStyle = '#2a0d04'; x.textAlign = 'left'; x.font = `800 330px ${DISP}`; x.fillText('96.7', 60, 470);
    x.fillStyle = '#fff'; x.font = `800 84px ${DISP}`; x.fillText('Open Door', 66, 140);
    x.fillStyle = '#2a0d04'; x.font = `600 44px ${SANS}`; x.fillText('Usability score. It started at 59.6.', 70, 575);
    x.textAlign = 'center'; x.font = `800 60px ${DISP}`; x.fillText('Come', 1155, 335); x.fillText('in', 1155, 400);
  },
  // Letrero de tienda colgado, con horario
  open(x, W, H) {
    x.fillStyle = '#4a2fb4'; x.fillRect(0, 0, W, H); x.fillStyle = '#5b3fcb'; for (let i = 0; i < 12; i++) if (i % 2) x.fillRect(i * W / 12, 0, W / 12, H);
    x.strokeStyle = '#f6f0e4'; x.lineWidth = 8; x.beginPath(); x.moveTo(230, 190); x.lineTo(450, 30); x.lineTo(670, 190); x.stroke(); x.fillStyle = '#ffc21a'; x.beginPath(); x.arc(450, 34, 22, 0, 7); x.fill();
    x.save(); x.translate(450, 380); x.rotate(-0.045); x.fillStyle = 'rgba(15,6,50,.4)'; x.beginPath(); x.roundRect(-342, -172, 700, 370, 46); x.fill(); x.fillStyle = '#f6f0e4'; x.beginPath(); x.roundRect(-350, -190, 700, 370, 46); x.fill(); x.strokeStyle = '#d4230f'; x.lineWidth = 12; x.beginPath(); x.roundRect(-324, -164, 648, 318, 30); x.stroke();
    x.fillStyle = '#d4230f'; x.textAlign = 'center'; x.font = `800 236px ${DISP}`; x.fillText('OPEN', 0, 78); x.restore();
    x.fillStyle = '#fff'; x.textAlign = 'left'; x.font = `800 124px ${DISP}`; x.fillText('to work', 880, 270); x.font = `600 50px ${SANS}`; x.fillText('Remote', 886, 376); x.fillText('Part-time', 886, 444); x.fillText('Or by project', 886, 512);
  },
  // Un flujo de n8n dibujado con cables
  bots(x, W, H) {
    x.fillStyle = '#0e3b2e'; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(255,255,255,.13)'; for (let i = 20; i < W; i += 40) for (let j = 20; j < H; j += 40) { x.beginPath(); x.arc(i, j, 2.5, 0, 7); x.fill(); }
    const N = [[800, 130, 'CV in', '#ff7a45'], [1060, 300, 'Score', '#ffd400'], [820, 520, 'Reply', '#7fd1ff'], [1210, 560, 'Report', '#c9b5ff']];
    x.lineWidth = 9; x.strokeStyle = '#f6f0e4'; for (const [a, b] of [[0, 1], [1, 2], [1, 3]]) { const [ax, ay] = N[a], [bx, by] = N[b]; x.beginPath(); x.moveTo(ax, ay); x.bezierCurveTo(ax + 20, ay + 130, bx - 20, by - 130, bx, by); x.stroke(); }
    for (const [cx, cy, s, c] of N) { x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.roundRect(cx - 122, cy - 48, 260, 112, 26); x.fill(); x.fillStyle = c; x.beginPath(); x.roundRect(cx - 130, cy - 58, 260, 112, 26); x.fill(); x.fillStyle = '#111'; x.textAlign = 'center'; x.font = `800 54px ${DISP}`; x.fillText(s, cx, cy + 16); }
    x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = `800 134px ${DISP}`; x.fillText('Bots', 70, 210); x.fillText('I built', 70, 340); x.font = `600 44px ${SANS}`; x.fillText('HireFast reads a job', 76, 470); x.fillText('application in 11 seconds.', 76, 528); x.fillText('Made in n8n.', 76, 586);
  },
};
export const adTex = (k) => paint(1400, 700, ADS[k]);
export const titleTex = (text, color) => paint(1024, 128, (x, W, H) => { x.fillStyle = '#0c0a1c'; x.fillRect(0, 0, W, H); x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, text, 104, W - 60); x.fillText(text, W / 2, H / 2 + 6); });

export function createPlane() {
  const group = new THREE.Group(), S = 2.9, mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.1, emissive: color, emissiveIntensity: 0.32, fog: false, ...o });
  const red = mat('#d4230f'), cream = mat('#f6f0e4'), dark = mat('#1a1826');
  const at = (g, x, y, z) => g.translate(x, y, z), add = (list, m) => { const o = new THREE.Mesh(mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g))), m); group.add(o); return o; };
  // vuela hacia la izquierda: la nariz mira a -x
  const hull = new THREE.LatheGeometry([[0, -3.1], [0.42, -3.05], [0.62, -2.6], [0.7, -1.4], [0.66, 0], [0.44, 1.7], [0.2, 3.2], [0, 3.35]].map(([a, b]) => new THREE.Vector2(a, b)), 28).rotateZ(-Math.PI / 2);
  const wing = (len, chord, thick) => new THREE.CapsuleGeometry(chord / 2, len, 6, 18).rotateX(Math.PI / 2).scale(1, thick / chord, 1);
  add([hull, at(new THREE.CapsuleGeometry(0.42, 0.7, 6, 16).rotateZ(-0.35).scale(1, 1, 0.16), 3, 0.8, 0)], red);
  add([at(wing(8.4, 1.35, 0.2), -1, 0.95, 0), at(wing(2.6, 0.8, 0.12), 2.9, 0.2, 0)], cream);
  add([at(new THREE.SphereGeometry(0.62, 20, 14).scale(1.25, 0.8, 0.86), -0.75, 0.5, 0), at(new THREE.SphereGeometry(0.3, 14, 10), -1.7, -1.15, 0.8), at(new THREE.SphereGeometry(0.3, 14, 10), -1.7, -1.15, -0.8), at(new THREE.CylinderGeometry(0.05, 0.05, 0.9), -1.55, -0.7, 0.6), at(new THREE.CylinderGeometry(0.05, 0.05, 0.9), -1.55, -0.7, -0.6)], dark);
  const prop = new THREE.Mesh(new THREE.CircleGeometry(1.35, 32).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, fog: false })); prop.position.x = -3.15; group.add(prop);
  const lamp = (c, x, y, z) => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(4), fog: false })); o.position.set(x, y, z); group.add(o); return o; };
  const blink = [lamp('#ff3020', -1, 1, 4.9), lamp('#ffffff', 3.4, 1.4, 0)];
  // Aviso de tela: ondea más hacia la cola
  const L = 24, T = 3.9, tex = paint(1536, 250, (x, W, H) => { x.fillStyle = '#f6f0e4'; x.fillRect(0, 0, W, H); x.fillStyle = '#d4230f'; x.fillRect(0, 0, 34, H); x.fillRect(W - 34, 0, 34, H); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#16130f'; fit(x, "Hi from Cali. Let's talk", 170, W - 170); x.fillText("Hi from Cali. Let's talk", W / 2, H / 2 + 8); });
  const time = { value: 0 }, cloth = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: tex }, t: time },
    vertexShader: 'varying vec2 u; varying float s; uniform float t; void main(){ u = uv; vec3 p = position; float k = uv.x; p.y += sin(k * 9. - t * 5.) * .5 * k; p.z += sin(k * 13. - t * 6.) * .9 * k; s = cos(k * 13. - t * 6.) * k; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
    fragmentShader: 'varying vec2 u; varying float s; uniform sampler2D map; void main(){ vec3 c = texture2D(map, u).rgb; gl_FragColor = vec4(c * (.74 + .16 * s), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(L, T, 70, 2), cloth); flag.position.x = 9 + L / 2; flag.frustumCulled = false; group.add(flag);
  const rope = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([[3.3, 0.1], [9, T / 2], [3.3, 0.1], [9, -T / 2]].map(([a, b]) => new THREE.Vector3(a, b, 0))), new THREE.LineBasicMaterial({ color: '#cfc8e6', fog: false })); group.add(rope);
  group.scale.setScalar(S); group.rotation.order = 'YXZ'; group.traverse((o) => { o.userData.live = true; });
  const LOOP = 34;
  return { group, fly(t, z) { time.value = t; const k = ((t + 9) % LOOP) / LOOP, x = 120 - k * 330; group.position.set(x, 102 + Math.sin(t * 0.7) * 2.2, z - 235); group.rotation.set(0.12, 0, Math.sin(t * 0.9) * 0.025); blink[0].visible = t % 1.2 < 0.6; blink[1].visible = (t + 0.5) % 1.2 < 0.2; } };
}
