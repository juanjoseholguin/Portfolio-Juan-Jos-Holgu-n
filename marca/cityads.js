// Vallas publicitarias propias, marquesinas y la avioneta con aviso de la ciudad de noche
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const DISP = '"Bricolage Grotesque", sans-serif', SANS = '"Inter Tight", sans-serif';
const paint = (w, h, draw) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const fit = (x, text, size, max, weight = 800, family = DISP) => { do { x.font = `${weight} ${size}px ${family}`; size -= 4; } while (x.measureText(text).width > max && size > 12); };
const shape = (x, pts, color) => { x.fillStyle = color; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); };

const ADS = {
  // La misma pantalla dos veces: a lápiz y ya programada
  build(x, W, H) {
    x.fillStyle = '#f4efe2'; x.fillRect(0, 0, W, H); shape(x, [[760, 0], [W, 0], [W, H], [640, H]], '#1f4bff');
    const ui = (draw) => { draw(0, 0, 470, 330, 26); draw(34, 34, 150, 150, 18); draw(214, 44, 220, 34, 10); draw(214, 100, 160, 26, 10); draw(34, 222, 400, 74, 37); };
    x.save(); x.translate(110, 300); x.rotate(-0.03); x.strokeStyle = '#2a2a2e'; x.lineWidth = 7; x.lineCap = 'round';
    ui((a, b, w, h) => { x.beginPath(); for (const [k, l] of [[-9, 4], [6, -5]]) { x.moveTo(a + k, b + l); x.lineTo(a + w + 7, b - l); x.moveTo(a + w - l, b - 8); x.lineTo(a + w + l, b + h + 9); x.moveTo(a + w + 8, b + h + l); x.lineTo(a - 8, b + h - l); x.moveTo(a + l, b + h + 8); x.lineTo(a - l, b - 8); } x.stroke(); }); x.restore();
    x.save(); x.translate(830, 300); let i = 0; const C = ['#ffffff', '#ff5a36', '#15131c', '#b9b5c6', '#ffc21a']; ui((a, b, w, h, r) => { x.fillStyle = C[i++]; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); }); x.fillStyle = '#15131c'; x.textAlign = 'center'; x.font = `800 42px ${DISP}`; x.fillText('It works', 234, 273); x.restore();
    x.textAlign = 'left'; x.font = `800 124px ${DISP}`; x.fillStyle = '#15131c'; x.fillText('I draw it.', 90, 200); x.fillStyle = '#fff'; x.fillText('I code it.', 830, 200);
  },
  // Glitch en píxeles, asomado
  glitch(x, W, H) {
    x.fillStyle = '#ff8fcf'; x.fillRect(0, 0, W, H);
    const G = ['...####...', '.########.', '.########.', '##oo##oo##', '##oo##oo##', '##########', '##p####p##', '####mm####', '##########', '##########', '##.####.##', '#...##...#'], K = 52, C = { '#': '#6f6bff', o: '#15131c', p: '#ffb3dc', m: '#15131c' };
    G.forEach((r, j) => [...r].forEach((k, i) => { if (C[k]) { x.fillStyle = C[k]; x.fillRect(800 + i * K, 70 + j * K, K - 3, K - 3); } })); x.fillStyle = '#fff'; for (const i of [2, 6]) x.fillRect(800 + i * K, 70 + 3 * K, 24, 24);
    x.fillStyle = '#15131c'; x.textAlign = 'left'; x.font = `800 190px ${DISP}`; x.fillText('Ask', 70, 250); x.fillText('Glitch', 70, 425); x.font = `600 50px ${SANS}`; x.fillText('He knows my work,', 78, 525); x.fillText('and he answers fast.', 78, 588);
  },
  // Letrero de tienda colgado, con horario
  open(x, W, H) {
    x.fillStyle = '#4a2fb4'; x.fillRect(0, 0, W, H); x.fillStyle = '#5b3fcb'; for (let i = 0; i < 12; i++) if (i % 2) x.fillRect(i * W / 12, 0, W / 12, H);
    x.strokeStyle = '#f6f0e4'; x.lineWidth = 8; x.beginPath(); x.moveTo(230, 190); x.lineTo(450, 30); x.lineTo(670, 190); x.stroke(); x.fillStyle = '#ffc21a'; x.beginPath(); x.arc(450, 34, 22, 0, 7); x.fill();
    x.save(); x.translate(450, 380); x.rotate(-0.045); x.fillStyle = 'rgba(15,6,50,.4)'; x.beginPath(); x.roundRect(-342, -172, 700, 370, 46); x.fill(); x.fillStyle = '#f6f0e4'; x.beginPath(); x.roundRect(-350, -190, 700, 370, 46); x.fill(); x.strokeStyle = '#d4230f'; x.lineWidth = 12; x.beginPath(); x.roundRect(-324, -164, 648, 318, 30); x.stroke();
    x.fillStyle = '#d4230f'; x.textAlign = 'center'; x.font = `800 236px ${DISP}`; x.fillText('OPEN', 0, 78); x.restore();
    x.fillStyle = '#fff'; x.textAlign = 'left'; x.font = `800 124px ${DISP}`; x.fillText('to work', 880, 270); x.font = `600 50px ${SANS}`; x.fillText('Remote', 886, 376); x.fillText('Part-time', 886, 444); x.fillText('Or by project', 886, 512);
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
