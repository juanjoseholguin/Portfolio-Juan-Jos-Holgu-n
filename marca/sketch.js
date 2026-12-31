// La mesa de trabajo: al bajar, un lápiz dibuja la interfaz, el color la vuelve real y el código la enciende. Además, quien visita puede rayar la hoja.
import { wake, play } from './sfx.js';

const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), seg = (k, a, b) => clamp((k - a) / (b - a)), ease = (t) => 1 - (1 - t) ** 3;
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), j = (n) => (rnd() - 0.5) * 2 * n;

// Trazo a mano: pasa dos veces, no cierra exacto y se comba un poco. Sale de la geometría, sin filtros que frenen la página
const line = (x, y, X, Y, w = 2) => { const l = Math.hypot(X - x, Y - y), b = Math.min(5, l * 0.02); const one = () => `M${(x + j(w)).toFixed(1)} ${(y + j(w)).toFixed(1)}Q${((x + X) / 2 + j(b)).toFixed(1)} ${((y + Y) / 2 + j(b)).toFixed(1)} ${(X + j(w)).toFixed(1)} ${(Y + j(w)).toFixed(1)}`; return one() + one(); };
const box = (x, y, w, h) => [line(x, y, x + w, y), line(x + w, y, x + w, y + h), line(x + w, y + h, x, y + h), line(x, y + h, x, y)].join('');
const ring = (cx, cy, r, ry = r) => { let d = ''; const n = 26, a0 = rnd() * 6; for (let i = 0; i <= n * 1.9; i++) { const a = a0 + (i / n) * Math.PI * 2, k = 1 + j(0.02); d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * r * k).toFixed(1)} ${(cy + Math.sin(a) * ry * k).toFixed(1)}`; } return d; };
const scrawl = (x, y, w, h = 5) => { let d = `M${x} ${y}`; for (let i = 0; i < w / 9; i++) d += `Q${(x + i * 9 + 4).toFixed(1)} ${(y + (i % 2 ? h : -h) + j(2)).toFixed(1)} ${(x + (i + 1) * 9).toFixed(1)} ${(y + j(1.5)).toFixed(1)}`; return d; };

const PINK = '#e0218a', BLUE = '#2347e8';
// [trazo, color, grosor]: en el orden en que se dibujan
const STROKES = [
  [box(60, 96, 190, 376)], [line(130, 114, 180, 114)], [ring(155, 220, 62)], [ring(155, 220, 19)], [scrawl(92, 318, 126)], [scrawl(114, 342, 82, 3)],
  [ring(155, 402, 27)], [`M147 389L171 402L147 416Z`], [`M104 392L88 402L104 412ZM206 392L222 402L206 412Z`],
  [`M262 236C286 206 298 204 322 196M310 188L323 196L313 207`, BLUE, 3],
  [box(334, 60, 392, 278)], [line(334, 94, 726, 94)], [ring(354, 77, 5) + ring(372, 77, 5) + ring(390, 77, 5)], [scrawl(358, 134, 150, 9)], [scrawl(358, 166, 118, 9)], [scrawl(358, 200, 140, 3) + scrawl(358, 216, 96, 3)], [box(358, 246, 116, 40)],
  [box(540, 118, 160, 192)], [line(540, 118, 700, 310) + line(700, 118, 540, 310)],
  [ring(418, 268, 82, 36), PINK, 3.2], [ring(358, 414, 21)], [ring(414, 414, 21)], [ring(470, 414, 21)], [ring(526, 414, 21)], [box(578, 394, 124, 42)],
];

const NOTES = [[2, 4, -6, '#ffe14d', ['Who is', 'it for?']], [204, 0, 5, '#ff9fd0', ['Where do', 'they stop?']], [650, -6, 6, '#a9e6ff', ['Test it', 'again']]];
const CODE = '<Player side="A" onPlay={spin} />';

export function createSketch(root) {
  const svg = root.querySelector('.sk-art'), pin = root.querySelector('.sk-pin'), steps = [...root.querySelectorAll('.sk-steps li')];
  svg.innerHTML = `
    <defs><clipPath id="sk-wipe"><rect x="0" y="0" width="0" height="560" /></clipPath><clipPath id="sk-rest"><rect x="-20" y="-60" width="840" height="680" /></clipPath><linearGradient id="sk-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1a86" /><stop offset="1" stop-color="#ff5a36" /></linearGradient></defs>
    <g class="sk-lines" fill="none" stroke="#33313a" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${STROKES.map(([d, c, w]) => `<path pathLength="1" d="${d}"${c === BLUE ? '' : ' clip-path="url(#sk-rest)"'}${c ? ` stroke="${c}"` : ''}${w ? ` stroke-width="${w}"` : ''} />`).join('')}</g>
    <g class="sk-real" clip-path="url(#sk-wipe)">
      <rect x="54" y="90" width="202" height="388" rx="34" fill="#15131c" /><rect x="63" y="99" width="184" height="370" rx="26" fill="#ff5a36" /><rect x="127" y="108" width="56" height="13" rx="7" fill="#15131c" />
      <g class="sk-disc"><circle cx="155" cy="220" r="66" fill="#15131c" /><g fill="none" stroke="#fff" stroke-opacity=".16"><circle cx="155" cy="220" r="56" /><circle cx="155" cy="220" r="46" /><circle cx="155" cy="220" r="36" /></g><path d="M155 220L112 176A62 62 0 0 1 146 158Z" fill="#fff" fill-opacity=".16" /><circle cx="155" cy="220" r="21" fill="#d7ff3a" /><circle cx="155" cy="211" r="3" fill="#15131c" /><circle cx="155" cy="220" r="3.4" fill="#15131c" /></g>
      <text class="sk-t" x="155" y="327" text-anchor="middle" font-size="25" fill="#15131c">Night in Cali</text><text class="sk-s" x="155" y="350" text-anchor="middle" font-size="14.5" fill="#15131c">Side A</text>
      <path d="M104 392L88 402L104 412ZM206 392L222 402L206 412Z" fill="#15131c" />
      <g class="sk-play" role="button" tabindex="-1"><circle cx="155" cy="402" r="29" fill="#15131c" /><path class="tri" d="M147 389L170 402L147 415Z" fill="#d7ff3a" /><path class="bars" d="M145 390h7v24h-7zM158 390h7v24h-7z" fill="#d7ff3a" /></g>
      <rect x="328" y="54" width="404" height="290" rx="16" fill="#15131c" /><path d="M328 94H732V328A16 16 0 0 1 716 344H344A16 16 0 0 1 328 328Z" fill="#f6f0e4" /><circle cx="354" cy="75" r="6" fill="#ff5a36" /><circle cx="374" cy="75" r="6" fill="#ffc21a" /><circle cx="394" cy="75" r="6" fill="#3ddc84" />
      <text class="sk-t" x="354" y="146" font-size="37" fill="#15131c">Press play,</text><text class="sk-t" x="354" y="182" font-size="37" fill="${BLUE}">stay a while</text><text class="sk-s" x="355" y="212" font-size="14.5" fill="#4a4558">Records from Cali</text>
      <rect x="354" y="242" width="124" height="46" rx="23" fill="${BLUE}" /><text class="sk-t" x="416" y="272" text-anchor="middle" font-size="20" fill="#fff">Listen</text>
      <rect x="536" y="114" width="172" height="206" rx="14" fill="url(#sk-sky)" /><circle cx="622" cy="206" r="40" fill="#ffc21a" /><path d="M536 262L584 214L618 250L654 204L708 262V306A14 14 0 0 1 694 320H550A14 14 0 0 1 536 306Z" fill="#15131c" />
      ${['#ff5a36', BLUE, '#d7ff3a', '#c9b5ff'].map((c, i) => `<circle cx="${358 + i * 56}" cy="414" r="24" fill="${c}" />`).join('')}<rect x="574" y="390" width="132" height="50" rx="25" fill="#15131c" /><text class="sk-t" x="640" y="422" text-anchor="middle" font-size="20" fill="#f6f0e4">Button</text>
    </g>
    <g class="sk-edge" opacity="0"><path d="M0 34V500" stroke="#ff5a36" stroke-width="5" stroke-linecap="round" /><rect x="-13" y="246" width="26" height="54" rx="13" fill="#ff5a36" /><path d="M-4 262v22M4 262v22" stroke="#fff" stroke-width="2.4" stroke-linecap="round" /></g>
    <g class="sk-hands"><text x="506" y="368" fill="${PINK}" data-a=".52">one clear action</text><text x="20" y="520" fill="${BLUE}" data-a=".34">close to the thumb</text></g>
    ${NOTES.map(([x, y, r, c, t], i) => `<g class="sk-note" data-i="${i}" data-r="${r}" data-x="${x}" data-y="${y}"><path d="M4 6H112V84H4Z" fill="#000" opacity=".12" /><path d="M0 0H112V66L96 82H0Z" fill="${c}" /><path d="M112 66L96 82V66Z" fill="#000" opacity=".16" />${t.map((l, k) => `<text x="11" y="${34 + k * 27}" fill="#22201c">${l}</text>`).join('')}</g>`).join('')}
    <g class="sk-code" opacity="0"><rect x="270" y="470" width="352" height="60" rx="14" fill="#15131c" /><text x="290" y="507" fill="#d7ff3a"></text></g>
    <g class="sk-pencil" opacity="0"><path d="M0 0L9 -24L24 -9Z" fill="#f0d2a4" /><path d="M0 0L3.4 -9L9 -3.4Z" fill="#33313a" /><path d="M9 -24L24 -9L112 -97L97 -112Z" fill="#ffc21a" /><path d="M14 -19L19 -14L107 -102L102 -107Z" fill="#e0a200" /><path d="M97 -112L112 -97L121 -106L106 -121Z" fill="#b9b5c6" /><path d="M106 -121L121 -106L129 -114Q134 -121 127 -128T114 -129Z" fill="#ff8fb8" /></g>`;
  const $ = (s) => svg.querySelector(s), paths = [...svg.querySelectorAll('.sk-lines path')], notes = [...svg.querySelectorAll('.sk-note')], hands = [...svg.querySelectorAll('.sk-hands text')], pencil = $('.sk-pencil'), wipe = $('#sk-wipe rect'), rest = $('#sk-rest rect'), edge = $('.sk-edge'), code = $('.sk-code'), type = $('.sk-code text');
  // Cada trazo dura según su largo, para que la mano vaya pareja
  const len = paths.map((p) => Math.sqrt(p.getTotalLength())), sum = len.reduce((a, b) => a + b, 0), full = paths.map((p) => p.getTotalLength()); let acc = 0; const span = len.map((l) => { const a = acc / sum; acc += l; return [a, acc / sum]; });
  let was = -1, spun = false;
  const spin = (v) => { svg.classList.toggle('spin', v); };
  function progress(k) {
    if (Math.abs(k - was) < 0.0004) return; was = k;
    notes.forEach((n, i) => { const t = ease(seg(k, 0.01 + i * 0.035 + (i === 2 ? 0.5 : 0), 0.09 + i * 0.035 + (i === 2 ? 0.5 : 0))), { x, y, r } = n.dataset; n.setAttribute('transform', `translate(${x} ${+y - (1 - t) * 90}) rotate(${+r + (1 - t) * 26})`); n.setAttribute('opacity', Math.min(1, t * 3).toFixed(2)); });
    const d = seg(k, 0.08, 0.56); let tip = null;
    paths.forEach((p, i) => { const t = seg(d, span[i][0], span[i][1]); p.style.visibility = t > 0 ? 'visible' : 'hidden'; p.style.strokeDashoffset = (1 - t).toFixed(4); if (t > 0 && t < 1) tip = p.getPointAtLength(full[i] * t); });
    pencil.setAttribute('opacity', tip ? 1 : 0); if (tip) pencil.setAttribute('transform', `translate(${tip.x.toFixed(1)} ${tip.y.toFixed(1)})`);
    hands.forEach((h) => { h.style.opacity = seg(k, +h.dataset.a, +h.dataset.a + 0.05); });
    const c = seg(k, 0.6, 0.82), e = c * c * (3 - 2 * c); wipe.setAttribute('width', (e * 760).toFixed(1)); rest.setAttribute('x', (e * 780 - 20).toFixed(1)); // el lápiz se borra donde ya hay color
    edge.setAttribute('transform', `translate(${(e * 760).toFixed(1)} 0)`); edge.setAttribute('opacity', c > 0 && c < 1 ? 1 : 0);
    const n = Math.round(seg(k, 0.83, 0.94) * CODE.length); code.setAttribute('opacity', seg(k, 0.81, 0.84).toFixed(2)); type.textContent = CODE.slice(0, n) + (n && n < CODE.length ? '|' : '');
    const live = k > 0.945; if (live !== spun) { spun = live; spin(live); }
    const s = k < 0.1 ? 0 : k < 0.6 ? 1 : k < 0.82 ? 2 : 3; steps.forEach((li, i) => { li.classList.toggle('on', i === s); li.classList.toggle('ok', i < s || k > 0.945); });
  }
  $('.sk-play').addEventListener('click', () => { wake(); play('tick'); spin(!svg.classList.contains('spin')); });

  // Hoja para rayar: mouse en cualquier parte; en celular, arrastrando hacia los lados (hacia arriba o abajo sigue siendo scroll)
  const cv = root.querySelector('.sk-paper'), x = cv.getContext('2d'), tools = root.querySelector('.sk-tools'), wipeBtn = root.querySelector('.sk-clear'); let ink = '#33313a', pen = null, W = 0, H = 0;
  const size = () => { const w = pin.clientWidth, h = pin.clientHeight; if (w === W && h === H) return; const old = W ? cv.cloneNode() : null; if (old) old.getContext('2d').drawImage(cv, 0, 0); const q = Math.min(devicePixelRatio, 1.5); cv.width = w * q; cv.height = h * q; x.setTransform(q, 0, 0, q, 0, 0); if (old) x.drawImage(old, 0, 0, old.width / q, old.height / q); W = w; H = h; };
  size(); new ResizeObserver(size).observe(pin);
  const at = (e) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  pin.addEventListener('pointerdown', (e) => { if (e.button || e.target.closest('button, .sk-play')) return; pen = { id: e.pointerId, p: at(e), v: 1 }; });
  addEventListener('pointermove', (e) => {
    if (!pen || e.pointerId !== pen.id) return;
    for (const ev of e.getCoalescedEvents?.() || [e]) {
      const q = at(ev), [a, b] = pen.p, d = Math.hypot(q[0] - a, q[1] - b); if (d < 1.5) continue;
      pen.v += (clamp(1.25 - d / 60, 0.45, 1.2) - pen.v) * 0.3; x.strokeStyle = ink; x.lineCap = 'round';
      // dos pasadas desfasadas: grafito, no línea de computador
      for (const [w, o, s] of [[3.4, 0.55, 0], [1.6, 0.6, 1.1]]) { x.globalAlpha = o; x.lineWidth = w * pen.v; x.beginPath(); x.moveTo(a + s, b - s); x.lineTo(q[0] + s, q[1] - s); x.stroke(); }
      pen.p = q; root.classList.add('drawn');
    }
  }, { passive: true });
  const up = () => { pen = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  tools.addEventListener('click', (e) => { const b = e.target.closest('[data-ink]'); if (!b) return; ink = b.dataset.ink; tools.querySelectorAll('[data-ink]').forEach((o) => o.setAttribute('aria-pressed', o === b)); });
  wipeBtn.addEventListener('click', () => { x.clearRect(0, 0, W, H); root.classList.remove('drawn'); });

  // Se dibuja sola al llegar (unos 5 s). Si siguen bajando va más rápido, pero nunca salta partes. Al volver desde arriba, empieza de nuevo
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches; let k = 0, scroll = 0, seen = false, raf = 0, last = 0;
  const tick = (now) => { raf = 0; const dt = Math.min(now - last, 50) / 1000; last = now; k = Math.min(1, k + dt * (scroll > k ? 0.42 : 0.2)); progress(k); if (k < 1 && seen) raf = requestAnimationFrame(tick); };
  progress(0);
  new IntersectionObserver(([e]) => {
    seen = e.intersectionRatio >= 0.6;
    if (!e.isIntersecting && e.boundingClientRect.top > 0) { k = 0; progress(0); }
    if (seen && still) progress((k = 1)); else if (seen && k < 1 && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }, { threshold: [0, 0.6] }).observe(pin);
  return { aim: (v) => { scroll = v; } };
}
