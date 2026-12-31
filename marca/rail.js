import { wake, play } from './sfx.js';

// Riel de ropa: cada herramienta es una prenda. Flechas, arrastre, rueda horizontal o clic en una vecina.
const ITEMS = [
  ['figma', 'Figma', 'Interfaces and clickable prototypes.', 'Black leather bomber'],
  ['javascript', 'JavaScript', 'The language that makes the web move.', 'Heavy cotton tee'],
  ['aftereffects', 'After Effects', 'Motion graphics and animation.', 'Violet leather bomber'],
  ['react', 'React', 'Interfaces built from components.', 'Raw black denim'],
  ['n8n', 'n8n', 'Automations that connect apps and AI.', 'Heavy cotton tee'],
  ['photoshop', 'Photoshop', 'Photo editing and digital composition.', 'Washed blue denim'],
  ['threejs', 'three.js', '3D in the browser, like the city below.', 'Heavy cotton tee'],
  ['blender', 'Blender', '3D modeling, lighting and rendering.', 'Orange leather bomber'],
  ['typescript', 'TypeScript', 'JavaScript with types, for safer code.', 'Brushed fleece hoodie'],
  ['illustrator', 'Illustrator', 'Vector art, logos and illustration.', 'Brushed fleece hoodie'],
  ['zeroheight', 'Zeroheight', 'Where design systems get documented.', 'Bone white denim'],
  ['gemini', 'Gemini', 'Google AI for text, images and agents.', 'Brushed fleece hoodie'],
];

export function createRail(root) {
  const $ = (s) => root.querySelector(s), n = ITEMS.length, stage = $('.rail-stage'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  stage.innerHTML = '<i class="rail-bar3d" aria-hidden="true"></i>' + ITEMS.map(([id, name], i) => `<button class="garment" type="button" tabindex="-1" data-i="${i}" aria-label="${name}"><img src="/rail/${id}.webp" alt="" draggable="false" decoding="async" /></button>`).join('');
  const els = [...stage.querySelectorAll('.garment')], imgs = els.map((e) => e.firstChild);
  imgs.forEach((im, i) => { const fit = () => { els[i].style.marginLeft = `${-im.offsetWidth / 2}px`; }; im.addEventListener('load', fit); new ResizeObserver(fit).observe(im); });
  let pos = 0, target = 0, vel = 0, swing = 0, sv = 0, cur = -1, drag = null, moved = 0, on = false, last = 0, hx = 0, ox = 0;
  const wrap = (d) => ((d % n) + n * 1.5) % n - n / 2;
  let touched = -1e4; const touch = () => { touched = performance.now(); wake(); };
  const go = (d) => { touch(); target = Math.round(target) + d; };

  function show(i) {
    if (performance.now() - touched < 1500) play('hanger', { gap: 110 });
    cur = i; const [, name, text, cloth] = ITEMS[i];
    $('.rail-no').textContent = `${i + 1} of ${n}`; $('.rail-bar i').style.scale = `${(i + 1) / n} 1`;
    $('.tools-name').textContent = name; $('.tools-text').textContent = text; $('.rail-cloth').textContent = cloth;
    const info = $('.tools-info'); info.classList.remove('refresh'); void info.offsetWidth; info.classList.add('refresh');
    els.forEach((e, k) => e.classList.toggle('cur', k === i));
  }
  function draw() {
    const w = stage.clientWidth, gap = w < 700 ? w * 0.52 : Math.min(w * 0.235, 360);
    els.forEach((e, i) => {
      const d = wrap(i - pos), a = Math.abs(d), s = Math.sign(d);
      e.style.visibility = a > 3.4 ? 'hidden' : 'visible'; if (a > 3.4) return;
      const k = Math.min(a, 1);
      // la prenda central mira al frente; las demás giran sobre el gancho, como en un perchero
      const x = s * (k * gap * 1.16 + Math.max(a - 1, 0) * gap * 0.62);
      e.style.transform = `translate3d(${x.toFixed(1)}px,0,${(-k * 190 - Math.max(a - 1, 0) * 70).toFixed(1)}px) rotateY(${(-s * k * 52 - s * Math.max(a - 1, 0) * 7 + (1 - k) * ox * 14).toFixed(2)}deg) rotateZ(${(swing * (1 + a * 0.25)).toFixed(2)}deg)`;
      e.style.zIndex = 20 - Math.round(a * 4);
    });
    const c = ((Math.round(pos) % n) + n) % n; if (c !== cur) show(c);
  }
  function tick(t) {
    if (!on) return;
    const dt = Math.min((t - last) / 1000 || 0.016, 0.04); last = t;
    const before = pos;
    pos += (target - pos) * (calm ? 1 : 1 - Math.exp(-dt * 12));
    vel = (pos - before) / dt;
    // péndulo: el movimiento del riel mece la ropa
    sv += (-swing * 60 - sv * 4.2 + vel * 26) * dt; swing = calm ? 0 : Math.max(-13, Math.min(13, swing + sv * dt));
    // quieto no dibuja: solo cuando la ropa se mueve o el puntero la gira
    if (Math.abs(target - pos) > 0.0005 || Math.abs(swing) > 0.02 || Math.abs(sv) > 0.05 || Math.abs(hx - ox) > 0.004) { ox += (hx - ox) * 0.2; draw(); } requestAnimationFrame(tick);
  }
  new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) { last = 0; requestAnimationFrame(tick); } }, { rootMargin: '10% 0px' }).observe(root);

  $('.rail-prev').addEventListener('click', () => go(-1));
  $('.rail-next').addEventListener('click', () => go(1));
  root.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); });
  stage.addEventListener('pointerdown', (e) => { touch(); drag = { x: e.clientX, t: target }; moved = 0; });
  addEventListener('pointermove', (e) => {
    const r = stage.getBoundingClientRect(); hx = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1));
    if (!drag) return; touched = performance.now(); const dx = e.clientX - drag.x; moved = Math.max(moved, Math.abs(dx)); target = drag.t - dx / (stage.clientWidth < 700 ? 190 : 330);
  }, { passive: true });
  const end = () => { if (drag) { target = Math.round(target); drag = null; } };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  stage.addEventListener('click', (e) => { const g = e.target.closest('.garment'); if (!g || moved > 6) return; const d = Math.round(wrap(+g.dataset.i - target)); if (d) go(d); else { sv += 90; play('hanger', { gain: 0.7 }); } });
  stage.addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); touched = performance.now(); target += e.deltaX / 420; clearTimeout(stage._t); stage._t = setTimeout(() => (target = Math.round(target)), 140); }, { passive: false });
  draw();
}
