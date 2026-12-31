const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Primera frase real (no corta en 'LORE.' ni en abreviaturas cortas)
const firstSentence = (t, max) => { t = String(t || 'Open the case study on Behance.').replace(/\s+/g, ' ').trim(); const m = /[.!?](\s|$)/g; let r; while ((r = m.exec(t))) { if (r.index >= 40) return t.slice(0, r.index + 1).slice(0, max); } return t.length > max ? t.slice(0, max - 1).trimEnd() + '…' : t; };
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
scrollTo(0, 0);
import { wake, play, muted, setMuted, onMute } from './sfx.js';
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
    .map((p) => ({ ...p, name: String(p.name).replace(/\s\?\s/g, ' · '), cover: '/' + String(p.cover).replace(/^\//, '') + (p.coverKey && !/\?/.test(p.cover) ? `?v=${p.coverKey.slice(0, 6)}` : '') }))
    .map((p) => ({ ...p, description: p.description || `${p.name.split(/[·|:]/)[0].trim()}: a design project from first concept to final visuals. See the full process on Behance.` }));
}
const projectsReady = loadProjects().catch(() => []);

// Después del primer cuadro: preparar el cielo no debe retrasar lo primero que se ve
requestAnimationFrame(() => setTimeout(() => import('./sky.js').then((m) => m.createSky()).catch((e) => console.warn('sky', e))));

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
// Lo pesado se arma cuando la página está quieta, para que el scroll no se trabe (espera 1,2 s como mucho)
let moved = 0; addEventListener('scroll', () => { moved = performance.now(); }, { passive: true });
const still = () => new Promise((r) => { const t0 = performance.now(), f = () => (performance.now() - moved > 140 || performance.now() - t0 > 1200 ? r() : setTimeout(f, 60)); f(); });
function queue(fn) { return (line = line.then(still).then(() => new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 600 }) : setTimeout(r, 60)))).then(fn).catch((e) => console.warn('3d', e))); }
// Firma en crema del pie: se construye cuando el usuario se acerca
const sign = $('[data-sign]');
if (sign) new IntersectionObserver(([en], io) => { if (!en.isIntersecting) return; io.disconnect(); queue(() => import('./cream.js').then((m) => m.createCream(sign, $('[data-cream]')))); }, { rootMargin: '200% 0px' }).observe(sign);
if (reduced) { $('.loader').remove(); document.body.classList.remove('loading'); document.body.classList.add('ready'); }
else requestAnimationFrame(loaderTick);
$$('.hero-name span').forEach((s, i) => s.style.setProperty('--i', i));

// Posiciones guardadas (sin medir en cada cuadro)
const hero = $('[data-hero]'), work = $('[data-tunnel]'), city = $('[data-city]');
// Frases que corren solas: cada una se repite para que la vuelta no se note
$$('.line').forEach((l) => { const g = l.innerHTML; l.innerHTML = [0, 1, 2, 3].map((i) => `<div${i ? ' aria-hidden="true"' : ''}>${g}</div>`).join(''); });
const sk = document.querySelector('[data-sketch]'); let desk = null;
if (sk) new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); import('./sketch.js').then((m) => { desk = m.createSketch(sk); desk.progress(clamp((scrollY - M.sk) / (M.skH - M.vh))); }).catch((err) => console.warn('sketch', err)); }, { rootMargin: '150% 0px' }).observe(sk);
let M = {};
const top = (el) => el.getBoundingClientRect().top + scrollY;
function measure() {
  M = { vh: innerHeight, vw: innerWidth, hero: top(hero), heroH: hero.offsetHeight, work: top(work), workH: work.offsetHeight, city: top(city), cityH: city.offsetHeight, sk: sk ? top(sk) : 0, skH: sk ? sk.offsetHeight : 0 };
}
measure();
addEventListener('resize', measure);
new ResizeObserver(measure).observe(document.body);

// Casco y lápiz: trayectoria con el scroll
const heroPin = $('.hero-pin'), pupils = $$('.pupil');
let deck = null; import('./turntable.js').then((m) => m.createTurntable($('[data-deck]'), $('.swap .words'))).then((d) => { deck = d; heroP = -1; }).catch((e) => { console.warn('deck', e); $('.swap .words').style.transform = 'none'; $$('.np button').forEach((b) => b.remove()); }); // sin 3D el título se lee completo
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

// Minijuego de Overprint: se carga cuando está cerca
new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); import('./overprint.js').then((m) => m.createOverprint($('[data-overprint]'))).catch((err) => console.warn('overprint', err)); }, { rootMargin: '150% 0px' }).observe($('[data-overprint]'));

// Ciudad 3D: se carga cuando está cerca
let cityApi = null;
new IntersectionObserver(async ([e], o) => {
  if (!e.isIntersecting) return;
  o.disconnect();
  const [{ createCity }, list] = await Promise.all([import('./city.js'), projectsReady]);
  queue(async () => { try { cityApi = await createCity($('.city-canvas'), list, $('.city-label')); idle = 0; return cityApi.ready; } catch (e) { console.warn('city', e); flatCity(); } });
}, { rootMargin: '250% 0px' }).observe(city);

// Sin 3D la avenida se cambia por las mismas pantallas en fila
function flatCity() {
  const box = document.createElement('div'); box.className = 'city-flat';
  box.innerHTML = [['ossara', '260484853', 'Ossara'], ['baluarte', '260484921', 'Baluarte'], ['second-sky', '260484991', 'Second Sky'], ['meeting-point', '260448797', 'Meeting Point'], ['wet-ink', '260486039', 'Wet Ink, an animated short']].map(([f, id, n]) => `<a href="https://www.behance.net/gallery/${id}" target="_blank" rel="noopener"><img src="/video/city/${f}.jpg" alt="" loading="lazy" /><b>${n}</b></a>`).join('');
  $('.city-hint').textContent = 'My games and a short film I animated. Click any of them to open it.';
  city.classList.add('flat'); $('.city-canvas').remove(); $('.city-pin').append(box); measure();
}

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
  if (lastIdx < 0 || (y + vh > M.work - 200 && y < M.work + M.workH + 200)) tunnelFrame(clamp((y - M.work) / (M.workH - vh)));
  if (cityApi && y + vh > M.city && y < M.city + M.cityH) cityUi.style.opacity = (1 - clamp((y - M.city) / (M.cityH - vh) * 13)).toFixed(3);
  cityApi?.progress(clamp((y - M.city) / (M.cityH - vh)), y + vh > M.city && y < M.city + M.cityH);
  if (Math.abs(scrollY - lastY) > 6) { nav.classList.toggle('hide', scrollY > lastY && scrollY > 300); lastY = scrollY; }
  if (desk && y + vh > M.sk && y < M.sk + M.skH) desk.progress(clamp((y - M.sk) / (M.skH - vh)));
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

// Sonido: un solo botón apaga los efectos y el televisor
const soundBtn = $('.sound');
onMute((m) => { soundBtn.setAttribute('aria-checked', !m); soundBtn.title = m ? 'Sound off' : 'Sound on'; });
soundBtn.addEventListener('click', () => setMuted(!muted()));

// Lista de servicios: imagen que sigue al cursor

// Toggles
$$('.toggles .tgl').forEach((t) => t.addEventListener('click', () => { const on = t.classList.toggle('on'); t.setAttribute('aria-checked', on); }));

// Ruleta de proyectos: se gira arrastrando o con flechas, la página baja normal.
// Hay 12 puestos y pasan todos los proyectos: los de atrás, que no se ven, se van cambiando. El orden es el del perfil de Behance.
// Proyectos que ya tienen su propia sección: la rueda muestra solo los demás
const ELSEWHERE = new Set(['259286577', '260453947', '259082025', '258911583', '256507675', '221578125', '260484853', '260484921', '260484991', '260448797', '260486039']);
const rl = $('[data-roulette]');
projectsReady.then((all) => {
  if (!rl || !all.length) return;
  const list = all.filter((p) => !ELSEWHERE.has(String(p.id))); if (!list.length) return;
  const N = list.length, n = 12, STEP = 360 / n, mod = (a, b) => ((a % b) + b) % b, wheel = $('.wheel', rl), stage = $('.rl-stage', rl), info = $('.rl-info', rl);
  const short = (p) => firstSentence(p.description, 170);
  wheel.innerHTML = '<div class="wcard" role="button"><img alt="" /></div>'.repeat(n);
  const cards = $$('.wcard', wheel);
  let ang = 0, target = 0, last = null, drag = null, moved = false, idle = 0, R = 960;
  const layout = () => { const m = innerWidth < 860; R = m ? 620 : 960; wheel.style.top = `${(m ? 130 : 190) + R}px`; };
  layout(); addEventListener('resize', layout);
  const at = (a) => Math.round(-a / STEP), put = [];
  const place = (cur) => cards.forEach((c, s) => {
    const v = cur + mod(s - cur + n / 2, n) - n / 2, off = Math.abs(v - cur); c.tabIndex = off < 2 ? 0 : -1; if (put[s] === v || off > 4) return;
    put[s] = v; const p = list[mod(v, N)]; c.firstChild.src = p.cover; c.setAttribute('aria-label', p.name);
  });
  let touched = -1e4; const touch = () => { touched = performance.now(); wake(); }; // al girar sola no suena
  const go = (d) => { target = Math.round(target / STEP) * STEP - d * STEP; idle = 0; };
  $('.rl-prev', rl).addEventListener('click', () => { touch(); go(-1); });
  $('.rl-next', rl).addEventListener('click', () => { touch(); go(1); });
  stage.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, t: target }; moved = false; idle = 0; touch(); });
  addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 5) moved = true; touched = performance.now(); target = drag.t + dx * 0.12; });
  addEventListener('pointerup', () => { if (drag) { target = Math.round(target / STEP) * STEP; drag = null; } });
  const zoom = $('.rl-zoom');
  const openZoom = (p) => { $('img', zoom).src = p.cover; $('b', zoom).textContent = p.name; $('p', zoom).textContent = p.description || ''; $('a', zoom).href = p.url; zoom.hidden = false; $('.rl-close', zoom).focus(); };
  const closeZoom = () => { zoom.hidden = true; };
  $('.rl-close', zoom).addEventListener('click', closeZoom);
  zoom.addEventListener('click', (e) => { if (e.target === zoom) closeZoom(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeZoom(); });
  cards.forEach((c, s) => {
    const act = () => {
      if (moved) return;
      const cur = at(target), d = mod(s - cur + n / 2, n) - n / 2; if (!d) return openZoom(list[mod(cur, N)]); touch(); go(d);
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
      const v = at(ang);
      if (v !== last) { if (last !== null && performance.now() - touched < 1500) play('tick'); last = v; place(v); const k = mod(v, N); cards.forEach((c, i) => c.classList.toggle('cur', i === mod(v, n))); $('b', info).textContent = list[k].name; $('p', info).textContent = short(list[k]); $('.rl-count', info).textContent = `${k + 1} of ${N}`; }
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


// Holgui, el personaje 3D
addEventListener('load', () => setTimeout(() => queue(() => import('./ghost.js').then((m) => m.createGhost())), 900));

// TV: se reproduce ahí mismo, perillas de escena y volumen
const tv = $('[data-tv]');
if (tv) {
  const vid = $('.tv-video', tv), osd = $('.osd', tv), rec = $('.rec', tv);
  let vol = 3, osdT;
  vid.volume = vol / 4; onMute((m) => { vid.muted = m || vol === 0; });
  const flashOsd = (t) => { osd.textContent = t; osd.classList.add('on'); clearTimeout(osdT); osdT = setTimeout(() => osd.classList.remove('on'), 1400); };
  const sync = () => { const on = !vid.paused && !vid.ended; tv.classList.toggle('playing', on); rec.textContent = on ? '● PLAYING · CH 03' : vid.ended ? '↺ PLAY AGAIN' : '❚❚ PAUSED'; };
  ['play', 'pause', 'ended'].forEach((ev) => vid.addEventListener(ev, sync));
  $('.screen', tv).addEventListener('click', () => { if (vid.paused || vid.ended) vid.play().catch(() => {}); else vid.pause(); });
  $('.dial', tv).addEventListener('click', (e) => { e.currentTarget.style.rotate = `${(parseFloat(e.currentTarget.style.rotate) || 0) + 60}deg`; if (vid.duration) { vid.currentTime = (vid.currentTime + 10) % vid.duration; flashOsd(`+10 s · ${Math.floor(vid.currentTime)} s`); } });
  $('.dial.d2', tv).addEventListener('click', (e) => { vol = (vol + 1) % 5; vid.volume = vol / 4; vid.muted = vol === 0 || muted(); e.currentTarget.style.rotate = `${vol * 60}deg`; flashOsd('VOL ' + '▮'.repeat(vol) + '▯'.repeat(4 - vol)); });
  new IntersectionObserver(([en]) => { if (!en.isIntersecting && !vid.paused) vid.pause(); }).observe(tv);
  const near = new IntersectionObserver(([en]) => { if (en.isIntersecting) { vid.preload = 'metadata'; near.disconnect(); } }, { rootMargin: '900px' }); near.observe(tv);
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

// Hora local de Cali y barra de progreso de lectura
const clockEl = $('[data-clock]');
const tickClock = () => { if (clockEl) clockEl.textContent = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Bogota' }).format(new Date()); };
tickClock(); setInterval(tickClock, 30000);
const sp = $('.scroll-progress');
if (sp && !CSS.supports('animation-timeline: scroll()')) { let full = 1; const upd = () => sp.style.setProperty('--sp', (scrollY / full).toFixed(4)); new ResizeObserver(() => { full = Math.max(1, document.documentElement.scrollHeight - innerHeight); upd(); }).observe(document.body); addEventListener('scroll', upd, { passive: true }); upd(); }

// Cursor con etiqueta según lo que hay debajo
const LABELS = [['.sk-tools, .sk-play', ''], ['.sk-pin', 'Draw'], ['.wcard', 'View'], ['.tv70 .screen', 'Play'], ['.tcard', 'Open'], ['.garment', 'Drag'], ['.vinyl canvas, .vinyl-pad', 'Scratch'], ['.me-badge canvas', 'Pull'], ['.od-pin canvas', 'Knock'], ['.xp-pass canvas', 'Stamp'], ['.city canvas', 'Look'], ['.st-cta, .nav-3d', 'Go'], ['.cream-sign', 'Draw']];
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
