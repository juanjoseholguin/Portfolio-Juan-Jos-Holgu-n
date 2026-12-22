const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Primera frase real (no corta en 'LORE.' ni en abreviaturas cortas)
const firstSentence = (t, max) => { t = String(t || 'Open the case study on Behance.').replace(/\s+/g, ' ').trim(); const m = /[.!?](\s|$)/g; let r; while ((r = m.exec(t))) { if (r.index >= 40) return t.slice(0, r.index + 1).slice(0, max); } return t.length > max ? t.slice(0, max - 1).trimEnd() + '…' : t; };
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
scrollTo(0, 0);
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const ease = (t) => 1 - Math.pow(1 - t, 3);
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// Proyectos: los mismos datos en vivo que usa el portafolio 3D (se actualizan solos desde Behance).
async function loadProjects() {
  const get = (u) => fetch(u).then((r) => (r.ok ? r.json() : Promise.reject(r.status)));
  const [data, profile] = await Promise.all([
    get('/api/projects').catch(() => get('/data/projects.json')),
    get('/data/profile.json').catch(() => ({})),
  ]);
  const hidden = new Set((profile.hiddenProjects || []).map(String));
  return (data.projects || [])
    .filter((p) => !hidden.has(String(p.id)))
    .map((p) => ({ ...p, ...profile.projectCopy?.[p.id] }))
    .map((p) => ({ ...p, name: String(p.name).replace(/\s\?\s/g, ' · '), cover: '/' + String(p.cover).replace(/^\//, '') }))
    .map((p) => ({ ...p, description: p.description || `${p.name.split(/[·|:]/)[0].trim()}: a design project from first concept to final visuals. See the full process on Behance.` }));
}
const projectsReady = loadProjects().catch(() => []);

// Carga con contador
const count = $('#count');
document.body.classList.add('loading');
let shown = 0;
const target = { v: 0 };
const imgs = [];
let loaded = 0;
imgs.forEach((im) => (im.complete ? loaded++ : im.addEventListener('load', () => loaded++, { once: true })));
const start = performance.now();
function loaderTick(now) {
  const time = clamp((now - start) / 900);
  const step = Math.min(now - (loaderTick.t || now), 100); loaderTick.t = now;
  target.v = Math.min(time, (loaded + 1) / (imgs.length + 1) + 0.2) * 100;
  shown += (target.v - shown) * (1 - Math.exp(-step * 0.0077));
  count.textContent = String(Math.round(shown)).padStart(3, '0');
  if (shown < 99.5 && now - start < 6000) return requestAnimationFrame(loaderTick);
  count.textContent = '100';
  finishLoading();
}
// La chaqueta tapa el sitio hasta que se jala el cierre. Si WebGL falla, se entra directo.
const jacketEl = $('[data-jacket]');
let jacket = null;
const skipJacket = reduced || /#./.test(location.hash) || performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
const jacketReady = skipJacket ? null : zipUp(false).catch((e) => { console.warn('jacket', e); jacketEl.hidden = true; document.body.classList.remove('zipped'); return null; });
async function zipUp(startOpen) {
  const { createJacket } = await import('./jacket.js');
  jacket = await createJacket(jacketEl, {
    startOpen,
    onReveal: () => document.body.classList.add('ready'),
    onOpen: () => { document.body.classList.remove('loading', 'zipped'); jacket = null; },
  });
  document.body.classList.add('loading', 'zipped');
  return jacket;
}
async function finishLoading() {
  const j = await jacketReady;
  $('.loader').classList.add('out');
  if (!j) { document.body.classList.remove('loading'); document.body.classList.add('ready'); }
  setTimeout(() => $('.loader').remove(), 1200);
}
// El menú sigue activo con la chaqueta cerrada: se abre y lleva a la sección
$$('.nav a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  if (!jacket) return;
  e.preventDefault(); jacket.open().then(() => $(a.getAttribute('href'))?.scrollIntoView());
}));
import('./stage.js').then((m) => document.documentElement.classList.toggle('lite', m.lite));

// Las escenas 3D se arman de a una y en ratos libres, para que no se junten en un mismo tirón
let line = Promise.resolve();
function queue(fn) { return (line = line.then(() => new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 600 }) : setTimeout(r, 60)))).then(fn).catch((e) => console.warn('3d', e))); }
// Firma en crema del pie: se construye cuando el usuario se acerca
const sign = $('[data-sign]');
if (sign) new IntersectionObserver(([en], io) => { if (!en.isIntersecting) return; io.disconnect(); queue(() => import('./cream.js').then((m) => m.createCream(sign, $('[data-cream]')))); }, { rootMargin: '200% 0px' }).observe(sign);
if (reduced) { $('.loader').remove(); document.body.classList.remove('loading'); document.body.classList.add('ready'); }
else requestAnimationFrame(loaderTick);
$$('.hero-name span').forEach((s, i) => s.style.setProperty('--i', i));

// Posiciones guardadas (sin medir en cada cuadro)
const hero = $('[data-hero]'), work = $('[data-tunnel]'), city = $('[data-city]');
const lines = $$('.line');
const sk = document.querySelector('[data-sketch]'), skPaths = sk ? [...sk.querySelectorAll('.d')] : [];
let M = {};
const top = (el) => el.getBoundingClientRect().top + scrollY;
function measure() {
  M = { vh: innerHeight, vw: innerWidth, hero: top(hero), heroH: hero.offsetHeight, work: top(work), workH: work.offsetHeight, city: top(city), cityH: city.offsetHeight, lines: lines.map((l) => top(l)), sk: sk ? top(sk) : 0, skH: sk ? sk.offsetHeight : 0 };
}
measure();
addEventListener('resize', measure);
new ResizeObserver(measure).observe(document.body);

// Casco y lápiz: trayectoria con el scroll
const heroPin = $('.hero-pin'), pupils = $$('.pupil');
let deck = null; import('./turntable.js').then((m) => m.createTurntable($('[data-deck]'), $('.swap .words'))).then((d) => { deck = d; heroP = -1; });
let heroP = -1; function heroFrame(p) { if (p === heroP) return; heroP = p; deck?.progress(reduced ? 0 : p); heroPin.style.setProperty('--p', ease(p).toFixed(3)); }
addEventListener('pointermove', (e) => {
  const dx = clamp((e.clientX / innerWidth - 0.7) * 2, -1, 1), dy = clamp((e.clientY / innerHeight - 0.3) * 2, -1, 1);
  pupils.forEach((pp) => pp.setAttribute('transform', `translate(${dx * 4} ${dy * 5})`));
}, { passive: true });

// Túnel de tarjetas
const tunnel = $('.tunnel');
const GAP = 1100;
let cards = [], lastIdx = -1;
const COLORS = ['#d7ff3a', '#c9b5ff', '#ffd400', '#ff9ad5', '#7fd1ff', '#ff7a45'];
const workPin = $('.work-pin'), workName = $('#work-name'), wt = $('#work-title'), wd = $('#work-desc'), wi = $('.work-info');
projectsReady.then((all) => {
  const list = all.slice(0, 12);
  $('#work-n').textContent = String(list.length).padStart(2, '0');
  const st = $('#stat-projects'); if (st && all.length) st.dataset.count = all.length;
  const spots = [[-0.28, -0.12], [0.26, 0.1], [-0.18, 0.16], [0.3, -0.14], [0, 0.02], [-0.32, 0.04]];
  cards = list.map((p, i) => {
    const a = document.createElement('a');
    a.className = 'pcard'; a.href = p.url; a.target = '_blank'; a.rel = 'noopener';
    a.innerHTML = `<img src="${p.cover}" alt="" loading="lazy" decoding="async" /><div><h3></h3><span>${String(i + 1).padStart(2, '0')} ↗</span></div>`;
    a.querySelector('h3').textContent = p.name;
    a.setAttribute('aria-label', `${p.name}, open on Behance`);
    tunnel.append(a);
    const [sx, sy] = spots[i % spots.length];
    return { el: a, full: p.name, desc: firstSentence(p.description, 160), name: p.name.split(/[·|:.]/)[0].trim(), x: sx, y: sy, z: -i * GAP, r: (i % 2 ? 1 : -1) * (8 + (i % 3) * 5) };
  });
  window.dispatchEvent(new CustomEvent('projects', { detail: all }));
});
function tunnelFrame(q) {
  if (!cards.length) return;
  const travel = q * (cards.length - 1) * GAP + 600 + GAP * 0.5;
  const k = M.vw < 700 ? 0.5 : 1;
  for (const c of cards) {
    const z = c.z + travel;
    const fadeIn = clamp((z + 5200) / 1800), fadeOut = clamp(1 - (z - 300) / 500);
    const o = Math.min(fadeIn, fadeOut);
    c.el.style.opacity = o.toFixed(3);
    c.el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
    c.el.style.pointerEvents = o > 0.6 ? 'auto' : 'none';
    c.el.style.transform = `translate3d(${c.x * M.vw * k}px, ${c.y * M.vh}px, ${z}px) rotateY(${c.r * (1 - o * 0.6)}deg)`;
  }
  const idx = clamp(Math.floor((travel - 600 + GAP * 0.85) / GAP), 0, cards.length - 1);
  if (idx !== lastIdx) { lastIdx = idx; workPin.style.setProperty('--wbg', COLORS[idx % COLORS.length]); workName.textContent = cards[idx].name; wt.textContent = cards[idx].full; wd.textContent = cards[idx].desc; wi.classList.remove('flip'); void wi.offsetWidth; wi.classList.add('flip'); }
  $('#work-i').textContent = String(clamp(Math.round((travel - 600) / GAP) + 1, 1, cards.length)).padStart(2, '0');
}

new IntersectionObserver(async ([e], o) => { if (!e.isIntersecting) return; o.disconnect(); (await import('./rail.js')).createRail($('[data-rail]')); }, { rootMargin: '250% 0px' }).observe($('[data-rail]'));
for (const [sel, load] of [['[data-door]', async (e) => (await import('./door.js')).createDoor(e)], ['[data-badge]', async (e) => (await import('./badge.js')).createBadge(e)], ['[data-passport]', async (e) => (await import('./passport.js')).createPassport(e)]]) new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); queue(() => load(e.target)); }, { rootMargin: '220% 0px' }).observe($(sel));
projectsReady.then(async (all) => { if (all.length) (await import('./tube.js')).createTube($('[data-squeeze]'), all); });

// Ciudad 3D: se carga cuando está cerca
let cityApi = null;
new IntersectionObserver(async ([e], o) => {
  if (!e.isIntersecting) return;
  o.disconnect();
  const [{ createCity }, list] = await Promise.all([import('./city.js'), projectsReady]);
  queue(() => { cityApi = createCity($('.city-canvas'), list, $('.city-label')); return cityApi.ready; });
}, { rootMargin: '250% 0px' }).observe(city);

// Bucle principal con scroll suavizado
let sy = scrollY, lastY = scrollY;
const nav = $('.nav');
const cityUi = $(".city-ui");
let idle = 0;
function frame(t) {
  const diff = scrollY - sy;
  if (Math.abs(diff) < 0.4 && idle > 2) { requestAnimationFrame(frame); return; }
  idle = Math.abs(diff) < 0.4 ? idle + 1 : 0;
  sy += diff * (reduced ? 1 : 0.14);
  const y = sy, vh = M.vh;
  heroFrame(reduced ? 0 : clamp((y - M.hero) / (M.heroH - vh)));
  lines.forEach((l, i) => {
    if (y + vh < M.lines[i] - 200 || y > M.lines[i] + 400) return;
    const rel = clamp((y + vh - M.lines[i]) / (vh * 2));
    l.style.transform = `translateX(${(Number(l.dataset.speed) * (rel - 0.5) * 40) - (Number(l.dataset.speed) > 0 ? 30 : 10)}%)`;
  });
  if (lastIdx < 0 || (y + vh > M.work - 200 && y < M.work + M.workH + 200)) tunnelFrame(clamp((y - M.work) / (M.workH - vh)));
  if (y + vh > M.city && y < M.city + M.cityH) cityUi.style.opacity = (1 - clamp((y - M.city) / (M.cityH - vh) * 7)).toFixed(3);
  cityApi?.progress(clamp((y - M.city) / (M.cityH - vh)), y + vh > M.city && y < M.city + M.cityH);
  if (Math.abs(scrollY - lastY) > 6) { nav.classList.toggle('hide', scrollY > lastY && scrollY > 300); lastY = scrollY; }
  if (sk && y + vh > M.sk && y < M.sk + M.skH) { const k = clamp((y - M.sk) / (M.skH - vh)); skPaths.forEach((p, i) => (p.style.strokeDashoffset = (1400 * (1 - clamp((k - i * 0.07) / 0.45))).toFixed(1))); sk.classList.toggle('in', k > 0.82); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Apariciones y contadores
const io = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in');
  io.unobserve(e.target);
  $$('[data-count]', e.target).forEach((b) => {
    const to = Number(b.dataset.count), suf = b.dataset.suffix || '', t0 = performance.now();
    const step = (now) => { const k = ease(clamp((now - t0) / 1400)); b.textContent = Math.round(to * k) + suf; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}), { threshold: 0.25 });
$$('[data-reveal], [data-wipe]').forEach((el) => io.observe(el));
$$('.tools span').forEach((s, i) => s.style.setProperty('--n', i));

// Cursor, imanes y brillo del vidrio
const cursor = $('.cursor');
let mx = -100, my = -100, cx = -100, cy = -100;
addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });
if (matchMedia('(hover: hover)').matches) (function cur() { if (Math.abs(mx - cx) + Math.abs(my - cy) > 0.3) { cx += (mx - cx) * 0.22; cy += (my - cy) * 0.22; cursor.style.transform = `translate(${cx}px, ${cy}px)`; } requestAnimationFrame(cur); })();
document.addEventListener('pointerover', (e) => cursor.classList.toggle('big', !!e.target.closest('a, [data-drag], .city-canvas.hot')));
$$('[data-magnet]').forEach((el) => {
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    const dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
    el.style.transform = `translate(${dx * 0.18}px, ${dy * 0.25}px)`;
    el.style.setProperty('--gx', `${((e.clientX - r.left) / r.width) * 100}%`);
  });
  el.addEventListener('pointerleave', () => { el.style.transform = ''; });
});

// Stickers arrastrables
$$('[data-drag]').forEach((s) => {
  let sx0, sy0, ox, oy, on = false;
  s.addEventListener('pointerdown', (e) => {
    on = true; s.setPointerCapture(e.pointerId); s.classList.add('dragging');
    const pr = s.offsetParent.getBoundingClientRect(), r = s.getBoundingClientRect();
    sx0 = e.clientX; sy0 = e.clientY; ox = r.left - pr.left; oy = r.top - pr.top;
    Object.assign(s.style, { left: ox + 'px', top: oy + 'px', right: 'auto', bottom: 'auto' });
  });
  s.addEventListener('pointermove', (e) => { if (on) { s.style.left = ox + e.clientX - sx0 + 'px'; s.style.top = oy + e.clientY - sy0 + 'px'; } });
  const end = () => { on = false; s.classList.remove('dragging'); };
  s.addEventListener('pointerup', end); s.addEventListener('pointercancel', end);
});

// Modo oscuro
const modeBtn = $('.mode');
try { if (localStorage.getItem('dark') !== '0') document.documentElement.classList.add('dark'); } catch { document.documentElement.classList.add('dark'); }
const syncMode = () => { const on = document.documentElement.classList.contains('dark'); modeBtn.classList.toggle('on', on); modeBtn.setAttribute('aria-checked', on); };
syncMode();
modeBtn.addEventListener('click', () => { const on = document.documentElement.classList.toggle('dark'); syncMode(); try { localStorage.setItem('dark', on ? '1' : '0'); } catch {} });

// Lista de servicios: imagen que sigue al cursor

// Toggles
$$('.toggles .tgl').forEach((t) => t.addEventListener('click', () => { const on = t.classList.toggle('on'); t.setAttribute('aria-checked', on); }));

// Ruleta de proyectos: se gira arrastrando o con flechas, la página baja normal
const rl = $('[data-roulette]');
projectsReady.then((all) => {
  const list = all.slice(0, 12); if (!rl || !list.length) return;
  const n = list.length, STEP = 360 / n, wheel = $('.wheel', rl), stage = $('.rl-stage', rl), info = $('.rl-info', rl);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const short = (p) => firstSentence(p.description, 170);
  wheel.innerHTML = list.map((p, i) => `<div class="wcard" data-i="${i}" role="button" tabindex="0" aria-label="${esc(p.name)}"><img src="${p.cover}" alt="" loading="lazy" /></div>`).join('');
  const cards = $$('.wcard', wheel);
  let ang = 0, target = 0, last = -1, drag = null, moved = false, idle = 0, R = 760;
  const layout = () => { const m = innerWidth < 860; R = m ? 520 : 760; wheel.style.top = `${(m ? 165 : 200) + R}px`; };
  layout(); addEventListener('resize', layout);
  const idxOf = (a) => ((Math.round(-a / STEP) % n) + n) % n;
  const go = (d) => { target = Math.round(target / STEP) * STEP - d * STEP; idle = 0; };
  $('.rl-prev', rl).addEventListener('click', () => go(-1));
  $('.rl-next', rl).addEventListener('click', () => go(1));
  stage.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, t: target }; moved = false; idle = 0; });
  addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 5) moved = true; target = drag.t + dx * 0.12; });
  addEventListener('pointerup', () => { if (drag) { target = Math.round(target / STEP) * STEP; drag = null; } });
  const zoom = $('.rl-zoom');
  const openZoom = (p) => { $('img', zoom).src = p.cover; $('b', zoom).textContent = p.name; $('p', zoom).textContent = p.description || ''; $('a', zoom).href = p.url; zoom.hidden = false; $('.rl-close', zoom).focus(); };
  const closeZoom = () => { zoom.hidden = true; };
  $('.rl-close', zoom).addEventListener('click', closeZoom);
  zoom.addEventListener('click', (e) => { if (e.target === zoom) closeZoom(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeZoom(); });
  cards.forEach((c) => {
    const act = () => {
      if (moved) return;
      const i = +c.dataset.i, cur = idxOf(target);
      if (i === cur) return openZoom(list[i]);
      let d = i - cur; if (d > n / 2) d -= n; if (d < -n / 2) d += n; go(d);
    };
    c.addEventListener('click', act);
    c.addEventListener('keydown', (e) => { if (e.key === 'Enter') act(); });
  });
  let visible = false;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(rl);
  const tick = () => {
    if (visible) {
      idle += 1 / 60;
      if (!drag && idle > 4) { go(1); idle = 0; }
      ang += (target - ang) * 0.09;
      cards.forEach((c, i) => { const a = i * STEP + ang; c.style.transform = `rotate(${a}deg) translateY(${-R}px)`; });
      const idx = idxOf(ang);
      if (idx !== last) { last = idx; cards.forEach((c, i) => c.classList.toggle('cur', i === idx)); $('b', info).textContent = list[idx].name; $('p', info).textContent = short(list[idx]); }
    }
    requestAnimationFrame(tick);
  };
  tick();
});

// Stop motion de stickers
const popIo = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); popIo.unobserve(e.target); } }), { threshold: 0.25 });
$$('.pops').forEach((p) => popIo.observe(p));

// Salón de la fama: cartas coleccionables que se inclinan con el puntero
$$('.tcard').forEach((c) => {
  const move = (e) => {
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    c.style.setProperty('--rx', `${((0.5 - y) * 16).toFixed(2)}deg`); c.style.setProperty('--ry', `${((x - 0.5) * 20).toFixed(2)}deg`);
    c.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`); c.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
  };
  c.addEventListener('pointermove', move);
  c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
});

// Curvas de nivel (guiño a Wrapped 2026)
import('./topo.js').then(({ createTopo }) => {
  const hero = $('.topo-hero'), hof = $('.topo-hof');
  if (hero) createTopo(hero, { colors: ['#e9e3ff'], alpha: 0.22, levels: 9, lineWidth: 1.1, speed: 0.7 });
  if (hof) createTopo(hof, { colors: ['#ffd400', '#ff7a1a'], alpha: 0.3, levels: 8, speed: 0.6, step: 18 });
});

// Holgui, el personaje 3D
addEventListener('load', () => setTimeout(() => import('./ghost.js').then((m) => m.createGhost()), 900));

// Historia editorial: escenas con cortes mientras bajas
const story = $('[data-story]');
if (story) {
  const scenes = $$('.scene', story), n = scenes.length, bars = $$('.st-bars i', story), pin = $('.st-pin', story), pauseBtn = $('.st-pause', story), LAST = 7000;
  let cur = 0, f = 0, seen = false, held = false, paused = reduced, last = 0;
  const show = (idx) => {
    if (idx < 0 || idx >= n) return; f = 0; if (idx === cur) return;
    if (!reduced) {
      const paper = document.createElement('div'); paper.className = 'crumple'; paper.innerHTML = `<img src="${$('img', scenes[cur]).getAttribute('src')}" alt="" />`; $$('.crumple', pin).forEach((c) => c.remove()); pin.append(paper);
      const disp = $('#crumple feDisplacementMap'), t0 = performance.now();
      const warp = (now) => { const k = clamp((now - t0) / 700); disp?.setAttribute('scale', (Math.sin(k * Math.PI / 2) * 60).toFixed(1)); if (k < 1) requestAnimationFrame(warp); };
      requestAnimationFrame(warp); setTimeout(() => paper.remove(), 1250);
    }
    cur = idx; scenes.forEach((s, i) => { s.classList.toggle('on', i === idx); s.inert = i !== idx; }); paint();
  };
  const paint = () => bars.forEach((b, i) => b.style.setProperty('--f', i < cur ? 1 : i === cur ? f.toFixed(3) : 0));
  const label = () => { pauseBtn.textContent = paused ? 'Play' : 'Pause'; pauseBtn.setAttribute('aria-pressed', String(paused)); };
  const tick = (now) => {
    if (!seen) return; const dt = Math.min(now - last, 60); last = now;
    if (!paused && !held && f < 1) { f = Math.min(1, f + dt / LAST); if (f >= 1 && cur < n - 1) show(cur + 1); scenes[cur].style.setProperty('--k', f.toFixed(3)); paint(); }
    requestAnimationFrame(tick);
  };
  new IntersectionObserver(([e]) => { const was = seen; seen = e.intersectionRatio > 0.55; if (seen && !was) { last = performance.now(); requestAnimationFrame(tick); } }, { threshold: [0, 0.55, 0.6] }).observe(pin);
  // Un toque o un deslizamiento lateral pasa la página; mantener el dedo la detiene
  let x0 = 0, swiped = false;
  pin.addEventListener('pointerdown', (e) => { x0 = e.clientX; swiped = false; held = true; });
  addEventListener('pointerup', (e) => { if (!held) return; held = false; const dx = e.clientX - x0; if (Math.abs(dx) > 40) { swiped = true; show(cur + (dx < 0 ? 1 : -1)); } });
  addEventListener('pointercancel', () => { held = false; });
  $('.st-prev', story).addEventListener('click', () => { if (!swiped) show(cur - 1); }); $('.st-next', story).addEventListener('click', () => { if (!swiped) show(cur + 1); });
  pauseBtn.addEventListener('click', () => { paused = !paused; label(); });
  scenes.forEach((s, i) => { s.inert = i > 0; }); label(); paint();
}

// TV: se reproduce ahí mismo, perillas de escena y volumen
const tv = $('[data-tv]');
if (tv) {
  const vid = $('.tv-video', tv), osd = $('.osd', tv), rec = $('.rec', tv);
  let vol = 3, osdT;
  vid.volume = vol / 4;
  const flashOsd = (t) => { osd.textContent = t; osd.classList.add('on'); clearTimeout(osdT); osdT = setTimeout(() => osd.classList.remove('on'), 1400); };
  const sync = () => { const on = !vid.paused && !vid.ended; tv.classList.toggle('playing', on); rec.textContent = on ? '● PLAYING · CH 03' : vid.ended ? '↺ PLAY AGAIN' : '❚❚ PAUSED'; };
  ['play', 'pause', 'ended'].forEach((ev) => vid.addEventListener(ev, sync));
  $('.screen', tv).addEventListener('click', () => { if (vid.paused || vid.ended) vid.play().catch(() => {}); else vid.pause(); });
  $('.dial', tv).addEventListener('click', (e) => { e.currentTarget.style.rotate = `${(parseFloat(e.currentTarget.style.rotate) || 0) + 60}deg`; if (vid.duration) { vid.currentTime = (vid.currentTime + 10) % vid.duration; flashOsd(`+10 s · ${Math.floor(vid.currentTime)} s`); } });
  $('.dial.d2', tv).addEventListener('click', (e) => { vol = (vol + 1) % 5; vid.volume = vol / 4; vid.muted = vol === 0; e.currentTarget.style.rotate = `${vol * 60}deg`; flashOsd('VOL ' + '▮'.repeat(vol) + '▯'.repeat(4 - vol)); });
  new IntersectionObserver(([en]) => { if (!en.isIntersecting && !vid.paused) vid.pause(); }).observe(tv);
}

// Formulario de contacto: abre el correo ya escrito
const hello = $('[data-hello]');
hello?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(hello), btn = $('button', hello), note = $('.hello-note', hello);
  const data = Object.fromEntries(f);
  const mailto = () => { location.href = `mailto:juanjoseholguindesign@gmail.com?subject=${encodeURIComponent('Let\'s start a story · ' + data.name)}&body=${encodeURIComponent(`${data.msg}\n\n${data.name} · ${data.email}`)}`; };
  btn.disabled = true; btn.textContent = 'Sending…'; hello.classList.remove('sent', 'fail');
  try {
    const r = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    if (!r.ok) throw new Error(r.status);
    hello.reset(); hello.classList.add('sent'); btn.textContent = 'Sent ✓'; note.textContent = 'Got it! I will reply within a day.';
  } catch {
    btn.textContent = 'Send it ↗'; note.textContent = 'Opening your email app with your message ready…';
    setTimeout(mailto, 500);
  } finally { setTimeout(() => { btn.disabled = false; if (hello.classList.contains('sent')) btn.textContent = 'Send another ↗'; }, 2500); }
});

// Manifiesto: las palabras se encienden mientras bajas
const mf = $('[data-manifesto]');
if (mf) {
  const ws = $$('.w', mf), stars = $$('.mf-star', mf);
  let mfOn = false;
  new IntersectionObserver(([e]) => { mfOn = e.isIntersecting; if (mfOn) tickM(); }).observe(mf);
  const tickM = () => {
    if (!mfOn) return;
    const r = mf.getBoundingClientRect();
    if (r.bottom > 0 && r.top < innerHeight) {
      const p = clamp((-r.top + innerHeight * 0.35) / (r.height - innerHeight * 0.6));
      const n = Math.round(p * ws.length);
      ws.forEach((w, i) => w.classList.toggle('on', i < n));
      stars.forEach((s, i) => s.classList.toggle('on', p > 0.25 + i * 0.22));
    }
    requestAnimationFrame(tickM);
  };
}

// Hora local de Cali y barra de progreso de lectura
const clockEl = $('[data-clock]');
const tickClock = () => { if (clockEl) clockEl.textContent = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Bogota' }).format(new Date()); };
tickClock(); setInterval(tickClock, 30000);
const sp = $('.scroll-progress');
if (sp) { let full = 1; const upd = () => sp.style.setProperty('--sp', (scrollY / full).toFixed(4)); new ResizeObserver(() => { full = Math.max(1, document.documentElement.scrollHeight - innerHeight); upd(); }).observe(document.body); addEventListener('scroll', upd, { passive: true }); upd(); }

// Cursor con etiqueta según lo que hay debajo
const LABELS = [['.wcard', 'View'], ['.tv70 .screen', 'Play'], ['.tcard', 'Open'], ['.garment', 'Drag'], ['.tube', 'Squeeze'], ['.vinyl canvas', 'Scratch'], ['.me-badge canvas', 'Pull'], ['.od-pin canvas', 'Knock'], ['.xp-pass canvas', 'Stamp'], ['.city canvas', 'Look'], ['.st-cta, .nav-3d', 'Go'], ['.cream-sign', 'Draw']];
const clabel = $('.cursor-label');
document.addEventListener('pointerover', (e) => {
  const hit = LABELS.find(([sel]) => e.target.closest(sel));
  cursor.classList.toggle('label', !!hit); if (hit) clabel.textContent = hit[1];
});

// Imanes en botones y enlaces importantes
$$('.key, .pill, .hello button, .nav-3d, .st-cta').forEach((el) => {
  if (el.hasAttribute('data-magnet')) return;
  el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.2}px ${(e.clientY - r.top - r.height / 2) * 0.3}px`; });
  el.addEventListener('pointerleave', () => { el.style.translate = ''; });
});

// Títulos con máscara: cada línea sube al entrar en pantalla
const maskIO = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); maskIO.unobserve(e.target); } }), { threshold: 0.3 });
$$('h2.big:not([data-reveal]), .mf-pin .kicker').forEach((h) => {
  if (h.tagName !== 'H2') return;
  [...h.children].forEach((line) => { if (line.tagName === 'SPAN') line.innerHTML = `<span class="ln">${line.innerHTML}</span>`; });
  h.classList.add('mask'); maskIO.observe(h);
});

// Fotos que se revelan con cortina
$$('.tv-copy img').forEach((im) => { im.classList.add('reveal-img'); maskIO.observe(im); });

// Curva del contacto que se aplana al subir
const contactSec = $('.contact');
if (contactSec) {
  let lastK = -1; const curve = () => { const r = contactSec.getBoundingClientRect(); const k = clamp(r.top / innerHeight); if (k !== lastK) contactSec.style.setProperty('--curve', `${((lastK = k) * 18).toFixed(2)}vw`); };
  let near = false; new IntersectionObserver(([e]) => { near = e.isIntersecting; curve(); }, { rootMargin: '20% 0px' }).observe(contactSec);
  addEventListener('scroll', () => { if (near) curve(); }, { passive: true }); curve();
}

// Las animaciones CSS solo corren en la sección que se está viendo
const restIO = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('resting', !e.isIntersecting)), { rootMargin: '80px 0px' });
$$('section, footer, .band').forEach((el) => restIO.observe(el));

// Grano: una textura fija hecha una sola vez
{ const c = Object.assign(document.createElement('canvas'), { width: 160, height: 160 }), x = c.getContext('2d'), im = x.createImageData(160, 160); for (let i = 0; i < im.data.length; i += 4) { im.data[i] = im.data[i + 1] = im.data[i + 2] = Math.random() * 255; im.data[i + 3] = 255 * Math.random(); } x.putImageData(im, 0, 0); document.documentElement.style.setProperty('--grain', `url(${c.toDataURL()})`); }

// Ask Glitch: chat con IA sobre la carrera de Juan
const askSec = $('[data-ask]');
if (askSec) import('./ask.js').then((m) => m.createAsk(askSec));

// Servicios: cada tarjeta llega girando y su objeto tiene un gesto propio mientras está a la vista
const svcIO = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) e.target.classList.add('dealt'); e.target.classList.toggle('live', e.isIntersecting); }), { threshold: 0.08 });
$$('.svc li').forEach((li) => { svcIO.observe(li); li.addEventListener('click', () => { li.classList.remove('poke'); void li.offsetWidth; li.classList.add('poke'); }); });
