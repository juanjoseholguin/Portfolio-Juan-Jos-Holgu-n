// Ask Glitch: preguntas sobre la carrera de Juan José.
// Responde con una base de respuestas propia (gratis, sin IA). Solo si la pregunta no encaja con ningún tema, prueba la IA (api/ask).

const EMAIL = 'juanjoseholguindesign@gmail.com';

// Cada tema: palabras que lo activan (inglés y español, sin tildes) y su respuesta. El orden importa: lo más específico va primero.
// Preguntas sugeridas: [pregunta, palabras que la activan si alguien la escribe distinto, respuesta]. Solo hechos comprobados.
export const QA = [
  ['What games has he made?', /what games|which games|video ?games?|juegos|games has|his games/, 'Six you can play in the browser: Overprint (a comic book superhero), Ossara (dark fantasy), Baluarte (an open world walled city), Second Sky (superheroes and analog horror), Meeting Point (what to do in an emergency) and Dayjob (try a career for a day). Their screens are up in the night city above.'],
  ['What is Overprint?', /overprint|comic book|puerto tinta/, 'A 3D superhero game that looks like a printed comic. Every power is a way of drawing, so the whole city turns from halftone print to pencil, poster or ink. It has ten missions, three bosses and an open city. Play it at overprint-game.vercel.app.'],
  ['What is Ossara about?', /ossara|serpent|dark fantasy/, 'Ossara is his original dark fantasy game: three heroes, six chapters, two bosses and a serpent you can ride. Play it at ossara-game.vercel.app.'],
  ['What is Baluarte?', /baluarte|santa brisa|teo arrieta|open world/, 'An open world game set in Santa Brisa, a made-up walled city by the Caribbean. You are Teo Arrieta, a courier on a motorbike, and someone is cutting the light and the water so people sell their houses for coins. Play it at baluarte-game.vercel.app.'],
  ['What is Second Sky?', /second sky|analog horror|cendra/, 'A superhero game with analog horror. Another city hangs upside down over yours, and three heroes have six nights to push it back. Play it at second-sky-game.vercel.app.'],
  ['What does Meeting Point teach?', /meeting point|emergenc|earthquake|volcano|tsunami/, 'What to do in an earthquake, a flood, a landslide, a volcanic eruption and a tsunami. When it is time to decide, time stops, and each right answer links to the official guide it comes from. It also works as study cards on a phone.'],
  ['What is Dayjob?', /dayjob|day job|try a career|teenager/, 'A small 3D game for teenagers who have to pick a degree. You work one shift as a nurse, a digital designer or a chef, and leave with a card of what you liked and what you did not.'],
  ['What is Wet Ink?', /wet ink|short film|\bshort\b|cortometraje|\bfilm/, 'A five minute animated short set in the city of Overprint. A misprint and a paper cutter fight on a rooftop in the rain, and every cut costs him a layer of ink. Juan did the story, animation, sound and code.'],
  ['Did he use AI to make the games?', /(use|with|using).*\bai\b.*(game|site|project)|ai[- ]assisted|made with ai/, 'Yes, and he says so on each one. The games were built with AI-assisted development. The stories, characters and design direction are his.'],
  ['Do his games work on a phone?', /(game|play).*(phone|mobile|celular)|on (a|my) phone|vr\b|headset/, 'They have touch controls, tested so far only in phone-sized browser windows, not on real phones. A computer is the best way to play. Meeting Point also has a VR mode, only tested on an emulator.'],
  ['What is Blip?', /\bblip\b|theft|stolen|\bimei\b/, 'A concept app for phone theft alerts between neighbors. Alerts light up an area, never an exact spot, and disappear after 6 hours. It also helps you check a second-hand phone before you buy it. It runs on sample data.'],
  ['What is Daywear?', /daywear|themed day|photo app/, 'A daily photo app where the theme comes from the real calendar of themed days. The number on the page wears the costume, and your group answers with one photo or a short video. It is a working prototype with sample people.'],
  ['What is Dorsal?', /dorsal|first job|primer empleo/, 'A first job app for young people without experience. Teams of 3 or 4 solve paid problems for small businesses, and the number on your shirt goes up with each one solved. It is a prototype with sample data.'],
  ['What is Dispensa?', /dispensa|medicine|medicament|pharmac/, 'An app concept for Colombia that shows where a medicine was last seen in stock, and what to do when your health insurer does not deliver it. It works in Spanish and English, with sample data.'],
  ['What is Onfeet?', /onfeet|sneaker|\bshoes?\b|\btenis\b/, 'A concept sneaker store that tells you your size. You say what you usually wear, and it picks the size from reviews by people with feet like yours. The shoes were generated with Gemini and the reviews are samples.'],
  ['What is Blok?', /\bblok\b|student room|housing|\brent/, 'A way to find student rooms by what they really cost. You say what you can spend a month and a 3D neighbourhood lights up the rooms that fit, with bills, internet and the trip to class counted. Homes and prices are samples.'],
  ['What is Atlas UI?', /atlas|themes itself/, 'His design system for product teams: 11 accessible React components, documented tokens and a live theme builder. Change one hue and every component follows, and it darkens a color until it passes WCAG AA.'],
  ['What is Penny?', /penny|bookkeep|receipt|accounting|contabilidad/, 'An AI bookkeeping agent for freelancers. It files only what it is sure about and sends the rest to a review queue with its reasons. Correct it once and it turns that into a rule.'],
  ['What is Rep?', /\brep\b|strength|workout|\bgym\b|fitness/, 'A strength training app that works like a coach. It adjusts your next weight from how the last set went and how hard it felt, and tells you why that number makes sense. It is in English and Spanish.'],
  ['What is EcoVivo?', /ecovivo|eco vivo|aquarium|acuario|pacific/, 'An aquarium on the web that fills with drawings of animals from the Pacific. The interface is in Spanish.'],
  ['What is CollegePrep?', /collegeprep|college prep|meal|recipe/, 'A web app that helps students plan healthy meals on a budget, with recipes, shopping lists and expense tracking. He made it with a team.'],
  ['What is Sintonía?', /sintonia|advis|asesor/, 'An n8n bot he built for the Master\'s in Design & Media at Icesi. It books advising sessions automatically, so nobody has to coordinate them by hand.'],
  ['Can he do a one month project?', /one month|month[- ]long|how long|short project|deadline|un mes/, 'Until January 2027 he can take projects of about a month. From February he is back in class, so shorter ones fit better, and he has more hours again in July and August.'],
  ['Can he work full-time?', /full[- ]?time|tiempo completo|internship|practicas/, 'Not yet. He is studying, so he takes part-time and freelance work, preferably remote. Full-time works for him from early 2028, when his internship starts.'],
  ['Does he work alone or in teams?', /\bteams?\b|\balone\b|collaborat|equipo/, 'Both. Open Door was a team of 5 and HireFast a team of 4, while Atlas UI, Penny, Rep and the games are his own. He says he does his best work in a team that cares about the small details.'],
  ['How does he test his designs?', /\btest|research process|usability|validate|prueba/, 'With the people who will use them. In Open Door he ran two rounds of usability tests with residents, and the SUS score went from 59.6 to 81.9 and then 96.7.'],
  ['What is his design process?', /process|\bsteps\b|how does he work|workflow|proceso/, 'He talks to the people who will use it, designs in Figma, tests, fixes what they showed him, and then codes it in React or plain JavaScript.'],
  ['Where can I see his code?', /github|source code|\brepos?\b|see (his|the) code|codigo/, 'On GitHub: github.com/juanjoseholguin. Most of his own projects there have a live demo too.'],
  ['Where can I see all his case studies?', /case stud|all his (work|projects)|see more|behance|casos/, 'On Behance: behance.net/juanjoseholguin. The project wheel on this page has them too, in the same order.'],
  ['Does he teach?', /\bteach(es)?\b(?!ing)|professor|ensena|profesor/, "Yes. Since July 2026 he is a Teaching Assistant in Icesi's Master's in Design & Media."],
  ['What semester is he in?', /semester|semestre|graduat/, 'He is in his 7th semester of Interactive Media Design at Universidad Icesi, and expects to finish in 2028.'],
  ['Does he have a scholarship?', /scholar|colgate|\bbeca/, 'Yes, he studies on a Colgate-Palmolive scholarship. He is also on the student committee of his program.'],
  ['What does he do in 3D?', /in 3d|3d work|blender|modell?ing/, 'He builds 3D for the browser with three.js, like the turntable, the door and the night city on this page, plus whole games. He also models in Blender.'],
  ['What is the cream at the bottom?', /cream\b|crema|bottom of the page|signature/, 'That is his last name, holguín, piped in cream. Draw on it with your cursor and it will write itself again.'],
  ['What is the secret on this page?', /secret|easter egg|hidden|toy|what can i (do|touch)/, 'There is no big secret, but plenty to touch: scratch the record, pull his badge, knock twice on the door, spin the project wheel and stamp the passport.'],
];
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
  [/full[- ]?time|part[- ]?time|freelance|avail|\bstart|when can|hire|hiring|disponib|empez|cuando/, 'Juan takes freelance and part-time remote projects all year, but not full-time jobs until early 2028. He has the most free hours in December, January, July and August, when university is on break.'],
  [/contact|e-?mail|\breach|talk to|write to|get in touch|linkedin|behance|correo/, `The fastest way is email: ${EMAIL}. You can also tap "Let's talk" at the top of the page.`],
  [/automat|n8n|gemini|\bai\b|\bia\b|\bbots?\b|chatbot|inteligencia artificial/, 'Yes! He builds AI automations with n8n and Google Gemini. HireFast screens job applicants in about 11 seconds instead of 6 minutes, and Sintonía is an n8n bot that books advising sessions.'],
  [/sintonia|advis|asesor/, 'Sintonía is an n8n bot Juan built that books advising sessions automatically, so nobody has to coordinate them by hand.'],
  [/this (site|page|website|portfolio)|how .*(built|made)|three\.?js|\b3d\b/, 'This site is a scroll-driven portfolio Juan designed and coded himself, plus a 3D portfolio in three.js. It syncs his projects from Behance automatically. And yes, he made me too.'],
  [/\btools?\b|software|stack|figma|program|\bcode|coding|react|javascript|typescript|front|develop|herramienta/, 'For design he uses Figma, Zeroheight, Illustrator, Photoshop and After Effects. For code: JavaScript, TypeScript, React, Three.js, HTML, CSS, Git and Vercel, plus n8n and Docker for automations. He is learning Python.'],
  [/skill|good at|strength|habilidad/, 'His strengths are user research, interaction design, prototyping and design systems, and he can build what he designs in code. He also does branding, illustration, motion and 3D for the web, including browser games.'],
  [/study|studi|school|universit|college|degree|educat|icesi|scholar|beca|estudi/, 'He studies Interactive Media Design at Universidad Icesi in Cali (2023 to 2028) on a Colgate-Palmolive scholarship. He is also on the student committee of his program.'],
  [/language|english|spanish|idioma|ingles/, 'Spanish is his native language, and his English is B2, certified by Universidad Icesi. He is happy to work with clients in either one.'],
  [/where|based|\blive|location|\bcity|country|\bcali\b|colombia|remote|donde/, 'Juan is based in Cali, Colombia, and works remotely with clients anywhere.'],
  [/experience|\bjobs?\b|worked|teaching|assistant|career|client|trabajo|experiencia/, "He has been a Teaching Assistant for Icesi's Master's in Design & Media since July 2026. He has also done projects with real clients like Promotora Esquema (Open Door) and Fundación Carvajal, and built AI tools like HireFast and Sintonía."],
  [/service|offer|help me|what can he|can he (make|design|build)|website|landing|\bweb\b|servicio/, 'He can design your product in Figma, build websites and landing pages, set up AI automations with n8n, and make motion graphics, short videos and reels.'],
  [/hobb|for fun|free time|personal|\blikes?\b|coffee|\bcafe|gusta/, 'Outside of work he loves stop motion, posters, board games and a good coffee. He works best in a team that cares about the details.'],
  [/projects?\b|portfolio|built|\bmade\b|proyecto/, 'Quite a few. Apps like Open Door, Dispensa, Dorsal, Blip and Daywear, the design systems LORE and Atlas UI, AI tools like HireFast and Penny, browser games like Overprint and Ossara, the board game Carrera a la Locura and the animated short Wet Ink. Ask me about any of them.'],
  [/best|mejor|what does|what do|who is|about|quien|que hace|juan/, 'Juan is a UI/UX designer who also codes. He goes from user research to the Figma design to the working front-end, so the idea and the final product match. He also builds AI automations and motion pieces.'],
  [/\b(hi|hello|hey|yo|hola|buenas)\b/, "Boo! Hi there. Ask me about Juan's projects, awards, tools or when he can start."],
];

const OWN = 10; // de Glitch a premios
const clean = (q) => q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const local = (q) => {
  const s = clean(q), exact = QA.find(([t]) => clean(t) === s); if (exact) return exact[2];
  // Lo que ya tenía respuesta propia (nombres de casos, tarifas) manda sobre las palabras sueltas de las preguntas nuevas
  return TOPICS.slice(0, OWN).find(([re]) => re.test(s))?.[1] ?? QA.find(([, re]) => re.test(s))?.[2] ?? TOPICS.find(([re]) => re.test(s))?.[1];
};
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
  // Seis preguntas a la vista; cada una que se hace deja su lugar a otra, y el botón trae seis nuevas
  const chips = sec.querySelector('.ask-chips'), n = innerWidth < 860 ? 4 : 6, all = [...[...chips.querySelectorAll('button')].map((b) => b.textContent.trim()), ...QA.map(([t]) => t)];
  let next = 0; const take = () => all[next++ % all.length];
  const chip = () => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: take() }); b.addEventListener('click', () => { if (btn.disabled) return; ask(b.textContent); b.textContent = take(); }); return b; };
  const more = Object.assign(document.createElement('button'), { type: 'button', className: 'ask-more', textContent: 'More questions' });
  const fill = () => chips.replaceChildren(...Array.from({ length: n }, chip), more);
  more.addEventListener('click', () => { fill(); more.focus(); }); fill();
}
