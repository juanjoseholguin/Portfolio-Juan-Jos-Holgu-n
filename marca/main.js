const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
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
    .map((p) => ({ ...p, name: String(p.name).replace(/\s\?\s/g, ' · '), cover: '/' + String(p.cover).replace(/^\//, '') }));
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
  const time = clamp((now - start) / 1600);
  target.v = Math.min(time, (loaded + 1) / (imgs.length + 1) + 0.2) * 100;
  shown += (target.v - shown) * 0.12;
  count.textContent = String(Math.round(shown)).padStart(3, '0');
  if (shown < 99.5 && now - start < 6000) return requestAnimationFrame(loaderTick);
  count.textContent = '100';
  setTimeout(() => {
    $('.loader').classList.add('out');
    document.body.classList.remove('loading');
    document.body.classList.add('ready');
    setTimeout(() => $('.loader').remove(), 1200);
  }, 250);
}
if (reduced) { $('.loader').remove(); document.body.classList.remove('loading'); document.body.classList.add('ready'); }
else requestAnimationFrame(loaderTick);
$$('.hero-name span').forEach((s, i) => s.style.setProperty('--i', i));

// Posiciones guardadas (sin medir en cada cuadro)
const hero = $('[data-hero]'), work = $('[data-tunnel]'), city = $('[data-city]');
const lines = $$('.line');
let M = {};
const top = (el) => el.getBoundingClientRect().top + scrollY;
function measure() {
  M = { vh: innerHeight, vw: innerWidth, hero: top(hero), heroH: hero.offsetHeight, work: top(work), workH: work.offsetHeight, city: top(city), cityH: city.offsetHeight, lines: lines.map((l) => top(l)) };
}
measure();
addEventListener('resize', measure);
new ResizeObserver(measure).observe(document.body);

// Casco y lápiz: trayectoria con el scroll
const heroPin = $('.hero-pin'), pupils = $$('.pupil');
function heroFrame(p) { heroPin.style.setProperty('--p', ease(p).toFixed(3)); }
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
  const st = $('#stat-projects'); if (all.length) st.dataset.count = all.length;
  const spots = [[-0.28, -0.12], [0.26, 0.1], [-0.18, 0.16], [0.3, -0.14], [0, 0.02], [-0.32, 0.04]];
  cards = list.map((p, i) => {
    const a = document.createElement('a');
    a.className = 'pcard'; a.href = p.url; a.target = '_blank'; a.rel = 'noopener';
    a.innerHTML = `<img src="${p.cover}" alt="" loading="lazy" decoding="async" /><div><h3></h3><span>${String(i + 1).padStart(2, '0')} ↗</span></div>`;
    a.querySelector('h3').textContent = p.name;
    a.setAttribute('aria-label', `${p.name}, open on Behance`);
    tunnel.append(a);
    const [sx, sy] = spots[i % spots.length];
    return { el: a, full: p.name, desc: (p.description || 'Open the case study on Behance.').split(/(?<=\.)\s/)[0].slice(0, 140), name: p.name.split(/[·|:.]/)[0].trim(), x: sx, y: sy, z: -i * GAP, r: (i % 2 ? 1 : -1) * (8 + (i % 3) * 5) };
  });
  window.dispatchEvent(new CustomEvent('projects', { detail: all }));
});
function tunnelFrame(q) {
  if (!cards.length) return;
  const travel = q * (cards.length - 1) * GAP + 600;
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
  const idx = clamp(Math.round((travel - 600) / GAP), 0, cards.length - 1);
  if (idx !== lastIdx) { lastIdx = idx; workPin.style.setProperty('--wbg', COLORS[idx % COLORS.length]); workName.textContent = cards[idx].name; wt.textContent = cards[idx].full; wd.textContent = cards[idx].desc; wi.classList.remove('flip'); void wi.offsetWidth; wi.classList.add('flip'); }
  $('#work-i').textContent = String(clamp(Math.round((travel - 600) / GAP) + 1, 1, cards.length)).padStart(2, '0');
}

new IntersectionObserver(async ([e], o) => { if (!e.isIntersecting) return; o.disconnect(); (await import('./balls.js')).createBalls($('.balls')); }, { rootMargin: '100% 0px' }).observe($('.toolbox'));

// Ciudad 3D: se carga cuando está cerca
let cityApi = null;
new IntersectionObserver(async ([e], o) => {
  if (!e.isIntersecting) return;
  o.disconnect();
  const [{ createCity }, list] = await Promise.all([import('./city.js'), projectsReady]);
  cityApi = createCity($('.city-canvas'), list, $('.city-label'));
}, { rootMargin: '150% 0px' }).observe(city);

// Bucle principal con scroll suavizado
let sy = scrollY, lastY = scrollY;
const nav = $('.nav');
const cityUi = $(".city-ui");
function frame(t) {
  sy += (scrollY - sy) * (reduced ? 1 : 0.14);
  const y = sy, vh = M.vh;
  heroFrame(reduced ? 1 : clamp((y - M.hero) / (M.heroH - vh)));
  lines.forEach((l, i) => {
    const rel = clamp((y + vh - M.lines[i]) / (vh * 2));
    l.style.transform = `translateX(${(Number(l.dataset.speed) * (rel - 0.5) * 40) - (Number(l.dataset.speed) > 0 ? 30 : 10)}%)`;
  });
  tunnelFrame(clamp((y - M.work) / (M.workH - vh)));
  cityUi.style.opacity = (1 - clamp((y - M.city) / (M.cityH - vh) * 7)).toFixed(3);
  cityApi?.progress(clamp((y - M.city) / (M.cityH - vh)), y + vh > M.city && y < M.city + M.cityH);
  if (Math.abs(scrollY - lastY) > 6) { nav.classList.toggle('hide', scrollY > lastY && scrollY > 300); lastY = scrollY; }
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
$$('[data-reveal], [data-wipe], [data-sketch]').forEach((el) => io.observe(el));
$$('.tools span').forEach((s, i) => s.style.setProperty('--n', i));

// Cursor, imanes y brillo del vidrio
const cursor = $('.cursor');
let mx = -100, my = -100, cx = -100, cy = -100;
addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });
(function cur() { cx += (mx - cx) * 0.22; cy += (my - cy) * 0.22; cursor.style.transform = `translate(${cx}px, ${cy}px)`; requestAnimationFrame(cur); })();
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
try { if (localStorage.getItem('dark') === '1') document.documentElement.classList.add('dark'); } catch {}
modeBtn.addEventListener('click', () => { const on = document.documentElement.classList.toggle('dark'); try { localStorage.setItem('dark', on ? '1' : '0'); } catch {} });

// Lista de servicios: imagen que sigue al cursor
const svcImg = $('.svc-img');
$$('.svc li').forEach((li) => {
  li.addEventListener('pointerenter', () => { svcImg.src = li.dataset.img; svcImg.classList.add('on'); });
  li.addEventListener('pointerleave', () => svcImg.classList.remove('on'));
});
addEventListener('pointermove', (e) => { if (svcImg.classList.contains('on')) svcImg.style.transform = `translate(${e.clientX + 24}px, ${e.clientY - 120}px)`; }, { passive: true });

// Luces apagadas: la linterna sigue al cursor
const lights = $('[data-lights]');
projectsReady.then((all) => { $('.lights-grid').innerHTML = all.slice(0, 24).map((p) => `<img src="${p.cover}" alt="" loading="lazy" />`).join(''); });
lights.addEventListener('pointermove', (e) => { const r = lights.getBoundingClientRect(); lights.style.setProperty('--mx', `${e.clientX - r.left}px`); lights.style.setProperty('--my', `${e.clientY - r.top}px`); });
