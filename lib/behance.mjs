// Lectura de Behance compartida por la sincronización diaria y la API en vivo.
const headers = { 'User-Agent': 'Mozilla/5.0 (portfolio-sync)' };

const decode = (s) =>
  s
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();

export async function fromFeed(username) {
  const res = await fetch(`https://www.behance.net/feeds/user?username=${encodeURIComponent(username)}`, { headers });
  if (!res.ok) throw new Error(`feed no disponible (HTTP ${res.status})`);
  const xml = await res.text();
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, item]) => {
    const tag = (name) => item.match(new RegExp(`<${name}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${name}>`))?.[1] ?? '';
    const url = tag('link');
    const description = tag('description');
    return {
      id: url.match(/gallery\/(\d+)/)?.[1],
      name: decode(tag('title')),
      url,
      publishedOn: Math.floor(new Date(tag('pubDate')).getTime() / 1000),
      coverUrl: description.match(/<img src='([^']+)'/)?.[1]?.replace(/\/projects\/[^/]+\//, '/projects/808_webp/'),
      description: decode(description),
    };
  });
}

/* Servicio público de Behance: 200 si el proyecto es público, 404 si es privado o ya no existe. null si no se sabe. */
export async function checkPublic(id) {
  try {
    const url = `https://www.behance.net/services/oembed?format=json&url=${encodeURIComponent(`https://www.behance.net/gallery/${id}/x`)}`;
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(6000) });
    if (res.status === 404) return { public: false };
    if (!res.ok) return null;
    const { title = '', author_name: author = '' } = await res.json();
    return { public: true, name: title.replace(` - ${author}`, '').trim() };
  } catch {
    return null;
  }
}

/* Portada actual de un proyecto que no viene en el feed: la trae la tarjeta que Behance ofrece para insertarlo en otras páginas. */
export async function coverFromEmbed(id) {
  try {
    const res = await fetch(`https://www.behance.net/embed/project/${id}?ilo0=1`, { headers, signal: AbortSignal.timeout(9000) });
    if (!res.ok) return null;
    const file = (await res.text()).match(new RegExp(`/projects/[\\w]+/([\\w]*${id}\\.[\\w.-]+)`))?.[1];
    return file ? `https://mir-s3-cdn-cf.behance.net/projects/808_webp/${file}` : null;
  } catch {
    return null;
  }
}

const slug = (name) => name.normalize('NFD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-') || 'x';

/*
 * Lista completa, en el orden de Behance.
 * 1. El feed trae los primeros 12 del perfil, tal como están ordenados.
 * 2. Los demás siguen "order" (profile.json). Los que salen de los primeros 12 quedan justo después.
 * 3. Los que ya no son públicos se quitan; si vuelven a serlo, regresan.
 */
export function mergeProjects(top, saved, order = [], status = new Map()) {
  const byId = new Map(saved.map((p) => [String(p.id), p]));
  for (const p of top) byId.set(p.id, { ...byId.get(p.id), ...p, description: p.description || byId.get(p.id)?.description });
  for (const id of order) {
    const found = status.get(id);
    if (!byId.has(id) && found?.public) byId.set(id, { id, name: found.name, url: `https://www.behance.net/gallery/${id}/${slug(found.name)}` });
  }
  const topIds = top.map((p) => p.id);
  const rest = [...byId.keys()].filter((id) => !topIds.includes(id) && status.get(id)?.public !== false);
  rest.sort((a, b) => order.indexOf(a) - order.indexOf(b));
  return [...topIds, ...rest].map((id) => byId.get(id));
}

/* Lee Behance y arma la lista. Si el feed no responde, conserva lo guardado. */
export async function loadProjects(username, saved, order = []) {
  const top = (await fromFeed(username)).filter((p) => p.id);
  if (!top.length) throw new Error('el feed llegó vacío');
  const topIds = new Set(top.map((p) => p.id));
  const others = [...new Set([...order, ...saved.map((p) => String(p.id))])].filter((id) => !topIds.has(id));
  // El primero del feed siempre es público: si el servicio dice lo contrario, está fallando y no se quita nada.
  const [control, ...found] = await Promise.all([top[0].id, ...others].map(checkPublic));
  const status = control?.public ? new Map(others.map((id, i) => [id, found[i]])) : new Map();
  return mergeProjects(top, saved, order, status);
}

/* Nombre de la imagen de portada: cambia cuando se cambia la portada en Behance. */
export const coverKey = (url) => url?.split('/').pop();

/* Si un proyecto no trae descripción, la toma del resumen que Behance pone en la página del proyecto. */
export async function fillDescriptions(projects, max = 6) {
  const empty = projects.filter((p) => p && !String(p.description || '').trim() && p.url).slice(0, max);
  await Promise.all(empty.map(async (p) => {
    try {
      const html = await fetch(p.url, { headers, signal: AbortSignal.timeout(6000) }).then((r) => r.text());
      const meta = html.match(/<meta[^>]+(?:property="og:description"|name="description")[^>]+content="([^"]*)"/i)?.[1];
      if (meta && meta.trim()) p.description = decode(meta).trim();
    } catch {}
    if (!String(p.description || "").trim()) p.description = autoDescription(p.name);
  }));
  return projects;
}

/* Último recurso: una descripción corta armada con el nombre del proyecto. */
export function autoDescription(name = '') {
  const n = String(name);
  const kind = /ui\s*\/?\s*ux|ux\s*\/?\s*ui/i.test(n) ? 'A UI/UX case study' : /app/i.test(n) ? 'An app design project' : /web/i.test(n) ? 'A web design project' : /brand|logo|identity/i.test(n) ? 'A branding project' : /game|juego/i.test(n) ? 'A game design project' : /motion|animation/i.test(n) ? 'A motion design piece' : 'A design project';
  const title = n.split(/[|·:]/)[0].replace(/\b(ui|ux)\b/gi, '').replace(/[\/\s]+$/, '').trim();
  return `${kind}: ${title}, from research and concept to final interface. See the full process on Behance.`;
}
