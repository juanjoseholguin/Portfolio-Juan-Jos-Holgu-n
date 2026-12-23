// Ask Glitch: preguntas sobre la carrera de Juan José.
// Responde con una base de respuestas propia (gratis, sin IA). Solo si la pregunta no encaja con ningún tema, prueba la IA (api/ask).

const EMAIL = 'juanjoseholguindesign@gmail.com';

// Cada tema: palabras que lo activan (inglés y español, sin tildes) y su respuesta. El orden importa: lo más específico va primero.
export const TOPICS = [
  [/who are you|glitch|your name|are you (a|an) (bot|ai|ghost)/, "I'm Glitch, the little pixel ghost that lives on this portfolio. Juan made me so you can ask about his work, projects, awards, tools or availability."],
  [/salar|\brates?\b|pric|\bcost|charge|budget|how much|cuanto cobra|tarifa/, `I don't know his rates, they depend on the project. Write to ${EMAIL} with what you need and Juan will send you a quote.`],
  [/open ?door|puerta abierta|esquema|residential|conjunto/, 'Open Door is a community app for residential complexes, made with Promotora Esquema from July to November 2026. Juan did the user research, two rounds of usability tests with residents, the UI and the front-end. The usability score went from 59.6 in the first test to 96.7 in the last one.'],
  [/hirefast|recruit|reclut/, 'HireFast is an AI recruiter Juan built in n8n with Google Gemini. It scores each candidate on a 100-point rubric, logs everyone in a Google Sheets CRM and sends personalized Gmail replies. Screening went from 6 minutes to about 11 seconds per candidate, and it blocked 3 of 3 prompt-injection attacks.'],
  [/\blore\b|design system|\btokens?\b|component/, 'LORE is a design system for an app that turns shared memories into an editorial book. Juan worked on the brand, the foundations (color, tokens, type, spacing, grids) and 24 components with variants and states, documented in Zeroheight, plus 88 prototype screens for desktop and mobile.'],
  [/yango|\bride|taxi|\btrust|confianza/, 'Yango was a UX research project on how riders in Cali decide whether to trust a ride-hailing app. With what they learned, Juan and his team redesigned the app with clearer safety information and driver identification.'],
  [/carrera a la locura|board game|juego de mesa|\bnfc\b|card game/, 'Carrera a la Locura is a competitive board game with a digital NFC layer. Juan worked on the characters, mechanics, cards and packaging, and it won Best Visual Design at Premio Equinoccio 2026.'],
  [/besos de vino|stop ?motion|animat|animacion|\bvideos?\b|\bmotion|reels?\b/, 'Besos de Vino is a one-minute stop-motion animated poem, and it won Best Audiovisual Design at Premio Equinoccio 2025. Juan also makes motion graphics, short videos and reels.'],
  [/carvajal|fundacion/, 'With Fundación Carvajal (January to June 2025), Juan did interviews, user flows and high-fidelity prototypes for a digital solution. It was a class project with a real client.'],
  [/award|prize|\bwon\b|\bwin|premio|gano|ganado|equinoccio/, 'He has won two Premio Equinoccio awards at Pixel Media, the Interactive Media Design week at Universidad Icesi: Best Visual Design 2026 for the board game Carrera a la Locura, and Best Audiovisual Design 2025 for the stop-motion poem Besos de Vino.'],
  [/full[- ]?time|part[- ]?time|freelance|avail|\bstart|when can|hire|hiring|disponib|empez|cuando/, 'Juan takes freelance and part-time remote projects all year, but not full-time jobs. He has the most free hours in December, January, July and August, when university is on break.'],
  [/contact|e-?mail|\breach|talk to|write to|get in touch|linkedin|behance|correo/, `The fastest way is email: ${EMAIL}. You can also tap "Let's talk" at the top of the page.`],
  [/automat|n8n|gemini|\bai\b|\bia\b|\bbots?\b|chatbot|inteligencia artificial/, 'Yes! He builds AI automations with n8n and Google Gemini. HireFast screens job applicants in about 11 seconds instead of 6 minutes, and Sintonía is an n8n bot that books advising sessions.'],
  [/sintonia|advis|asesor/, 'Sintonía is an n8n bot Juan built that books advising sessions automatically, so nobody has to coordinate them by hand.'],
  [/this (site|page|website|portfolio)|how .*(built|made)|three\.?js|\b3d\b/, 'This site is a scroll-driven portfolio Juan designed and coded himself, plus a 3D portfolio in three.js. It syncs his projects from Behance automatically. And yes, he made me too.'],
  [/\btools?\b|software|stack|figma|program|\bcode|coding|react|javascript|typescript|front|develop|herramienta/, 'For design he uses Figma, Zeroheight, Illustrator, Photoshop and After Effects. For code: JavaScript, TypeScript, React, Three.js, HTML, CSS, Git and Vercel, plus n8n and Docker for automations. He is learning Python.'],
  [/skill|good at|strength|habilidad/, 'His strengths are user research, interaction design, prototyping and design systems, and he can build what he designs in code. He also does branding, illustration, motion and 3D for the web.'],
  [/study|studi|school|universit|college|degree|educat|icesi|scholar|beca|estudi/, 'He studies Interactive Media Design at Universidad Icesi in Cali (2023 to 2028) on a Colgate-Palmolive scholarship. He is also on the student committee of his program.'],
  [/language|english|spanish|idioma|ingles/, 'Spanish is his native language, and his English is B2, certified by Universidad Icesi. He is happy to work with clients in either one.'],
  [/where|based|\blive|location|\bcity|country|\bcali\b|colombia|remote|donde/, 'Juan is based in Cali, Colombia, and works remotely with clients anywhere.'],
  [/experience|\bjobs?\b|worked|teaching|assistant|career|client|trabajo|experiencia/, "He has been a Teaching Assistant for Icesi's Master's in Design & Media since July 2026. He has also done projects with real clients like Promotora Esquema (Open Door) and Fundación Carvajal, and built AI tools like HireFast and Sintonía."],
  [/service|offer|help me|what can he|can he (make|design|build)|website|landing|\bweb\b|servicio/, 'He can design your product in Figma, build websites and landing pages, set up AI automations with n8n, and make motion graphics, short videos and reels.'],
  [/hobb|for fun|free time|personal|\blikes?\b|coffee|\bcafe|gusta/, 'Outside of work he loves stop motion, posters, board games and a good coffee. He works best in a team that cares about the details.'],
  [/projects?\b|portfolio|built|\bmade\b|proyecto/, 'His main projects are Open Door (a community app tested with real residents), HireFast (an AI recruiter), LORE (a design system), the Yango research, the board game Carrera a la Locura and the stop-motion poem Besos de Vino. Ask me about any of them.'],
  [/best|mejor|what does|what do|who is|about|quien|que hace|juan/, 'Juan is a UI/UX designer who also codes. He goes from user research to the Figma design to the working front-end, so the idea and the final product match. He also builds AI automations and motion pieces.'],
  [/\b(hi|hello|hey|yo|hola|buenas)\b/, "Boo! Hi there. Ask me about Juan's projects, awards, tools or when he can start."],
];

const clean = (q) => q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const local = (q) => { const s = clean(q); return TOPICS.find(([re]) => re.test(s))?.[1]; };
const unknown = `Hmm, I don't know that one. Write to ${EMAIL} and Juan will answer it himself.`;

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
  const remote = async (q) => {
    try {
      const r = await fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: q, history }) });
      const data = await r.json();
      return r.ok && data.answer ? data.answer : null;
    } catch { return null; }
  };
  const ask = async (q) => {
    q = q.trim();
    if (!q || btn.disabled) return;
    add('me', q);
    input.value = '';
    btn.disabled = true;
    const wait = add('bot typing', 'Glitch is thinking…');
    let answer = local(q);
    if (answer) await new Promise((r) => setTimeout(r, 450));
    else answer = (await remote(q)) || unknown;
    wait.remove();
    add('bot', answer);
    history.push({ role: 'user', content: q }, { role: 'assistant', content: answer });
    btn.disabled = false;
    input.focus();
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); ask(input.value); });
  sec.querySelectorAll('.ask-chips button').forEach((b) => b.addEventListener('click', () => ask(b.textContent)));
}
