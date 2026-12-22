// Ask Glitch: preguntas sobre la carrera de Juan José, respondidas por IA (api/ask).
// Si la IA no responde, usa respuestas guardadas para las preguntas más comunes.

const FALLBACK = [
  [/best|mejor|hace|do\b|what does/i, 'Juan designs digital products and then builds them himself: research, UI in Figma, design systems and front-end. He also makes AI automations with n8n and motion pieces.'],
  [/open door/i, 'Open Door is a community app for residential complexes, made with Promotora Esquema. After two rounds of tests with residents, its usability score went from 81.9 to 96.7.'],
  [/autom|n8n|ai|ia\b/i, 'Yes! He built HireFast in n8n with Gemini: it screens applicants in about 11 seconds instead of 6 minutes. He also built Sintonía, a bot that books advising sessions.'],
  [/premio|award/i, 'Two Premio Equinoccio awards at Pixel Media, Icesi: Best Visual Design 2026 for Carrera a la Locura and Best Audiovisual Design 2025 for Besos de Vino.'],
  [/avail|dispon|start|empez/i, 'He takes freelance and part-time work all year, not full-time. He has more hours in December, January, July and August, when university is on break.'],
];
const fallback = (q) => (FALLBACK.find(([re]) => re.test(q)) || [null, "My connection flickered. Write to juanjoseholguindesign@gmail.com and Juan will answer that one himself."])[1];

export function createAsk(sec) {
  const log = sec.querySelector('.ask-log'), form = sec.querySelector('.ask-form'), input = form.querySelector('input'), btn = form.querySelector('button');
  const history = [];
  const add = (who, text) => {
    const m = document.createElement('div');
    m.className = `msg ${who}`;
    m.innerHTML = who === 'bot' ? '<span class="who" aria-hidden="true"></span><p></p>' : '<p></p>';
    m.querySelector('p').textContent = text;
    log.append(m);
    log.scrollTop = log.scrollHeight;
    return m;
  };
  const ask = async (q) => {
    q = q.trim();
    if (!q || btn.disabled) return;
    add('me', q);
    input.value = '';
    btn.disabled = true;
    const wait = add('bot typing', 'Glitch is thinking…');
    let answer;
    try {
      const r = await fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: q, history }) });
      const data = await r.json();
      answer = r.ok && data.answer ? data.answer : fallback(q);
    } catch {
      answer = fallback(q);
    }
    wait.remove();
    add('bot', answer);
    history.push({ role: 'user', content: q }, { role: 'assistant', content: answer });
    btn.disabled = false;
    input.focus();
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); ask(input.value); });
  sec.querySelectorAll('.ask-chips button').forEach((b) => b.addEventListener('click', () => ask(b.textContent)));
}
