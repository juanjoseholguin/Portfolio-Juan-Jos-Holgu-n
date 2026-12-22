// Tubo de proyectos: al apretarlo salen los proyectos como gotas de gel y se apilan. Cada gota abre su caso.
const GEL = ['#ff5a36', '#2bbf6a', '#7a5cff', '#26221c', '#ff5fae', '#2f8bff'];

export function createTube(root, list) {
  const tube = root.querySelector('.tube'), pile = root.querySelector('.pile'), hint = root.querySelector('.tube-hint');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const items = list.slice(4, innerWidth < 860 ? 13 : 18); let i = 0, rows = [], busy = false;
  const label = (p) => p.name.split(/\s*[·|:.]\s*/)[0].trim();

  function slot(w, h) {
    // llena la fila de abajo y sube, como fichas que caen
    const W = pile.clientWidth, gap = 6; let r = rows.findIndex((x) => x + w <= W); if (r < 0) { rows.push(0); r = rows.length - 1; }
    const x = rows[r]; rows[r] += w + gap; return { x, y: r * (h + 5) };
  }
  function squeeze() {
    if (busy) return;
    if (i >= items.length) { pile.replaceChildren(); rows = []; i = 0; }
    const p = items[i], a = document.createElement('a');
    a.className = 'gel'; a.href = p.url; a.target = '_blank'; a.rel = 'noopener'; a.style.setProperty('--gel', GEL[i % GEL.length]); a.textContent = label(p); a.title = p.name;
    pile.append(a); i++;
    const w = a.offsetWidth, h = a.offsetHeight, s = slot(w, h), tilt = [-2.5, 1.8, -1.2, 2.6, -1.8, 1.2][i % 6];
    a.style.left = `${s.x}px`; a.style.bottom = `${s.y}px`; a.style.rotate = `${tilt}deg`;
    if (hint) hint.textContent = i < items.length ? `${items.length - i} left in the tube` : 'Squeeze again to refill';
    if (calm) return;
    busy = true; setTimeout(() => (busy = false), 380);
    tube.classList.remove('press'); void tube.offsetWidth; tube.classList.add('press');
    const n = root.querySelector('.nozzle').getBoundingClientRect(), b = a.getBoundingClientRect();
    const dx = n.left + n.width / 2 - (b.left + b.width / 2), dy = n.top + n.height / 2 - (b.top + b.height / 2);
    a.animate([
      { transform: `translate(${dx}px,${dy}px) scale(.12,.3)`, opacity: 0, easing: 'cubic-bezier(.2,.8,.3,1)' },
      { transform: `translate(${dx}px,${dy + h * 0.6}px) scale(.55,1.15)`, opacity: 1, offset: 0.3, easing: 'cubic-bezier(.5,0,.9,.5)' },
      { transform: 'translate(0,0) scale(.98,1.06)', offset: 0.68, easing: 'ease-out' },
      { transform: 'translate(0,2px) scale(1.07,.82)', offset: 0.78, easing: 'ease-out' },
      { transform: 'translate(0,-7px) scale(.97,1.06)', offset: 0.88, easing: 'ease-in' },
      { transform: 'none' },
    ], { duration: 1050, fill: 'backwards' });
  }
  tube.addEventListener('click', squeeze);
  // Primeras gotas: solas al llegar, para que se entienda qué hace
  if (calm) { for (let k = 0; k < items.length; k++) squeeze(); return; }
  new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); let n = 0; const t = setInterval(() => { if (n++ >= 5 || i > 6) return clearInterval(t); squeeze(); }, 560); }, { threshold: 0.45 }).observe(root);
}
