// Trae los proyectos publicados en Behance y los guarda en public/data/projects.json.
// Fuentes: el feed RSS y el servicio oEmbed, los dos públicos. Sin claves ni inicio de sesión.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadProjects, fillDescriptions, coverKey, coverFromEmbed } from '../lib/behance.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = path.join(root, 'public/data');
const coverDir = path.join(root, 'public/covers');
const headers = { 'User-Agent': 'Mozilla/5.0 (portfolio-sync)' };

const profile = JSON.parse(await fs.readFile(path.join(dataDir, 'profile.json'), 'utf8'));
const username = profile.behanceUsername;

const exists = (file) => fs.access(file).then(() => true, () => false);

/* Guarda la portada, y la vuelve a bajar si cambió en Behance. */
async function withCover({ coverUrl, ...p }) {
  const file = `covers/${p.id}.webp`;
  const target = path.join(root, 'public', file);
  const saved = await exists(target);
  const key = coverKey(coverUrl);
  if (key && (!saved || p.coverKey !== key)) {
    const res = await fetch(coverUrl, { headers }).catch(() => null);
    if (res?.ok) {
      await fs.writeFile(target, Buffer.from(await res.arrayBuffer()));
      return { ...p, coverKey: key, cover: file };
    }
  }
  return { ...p, cover: saved ? file : p.cover ?? null };
}

async function main() {
  await fs.mkdir(coverDir, { recursive: true });
  const saved = await fs
    .readFile(path.join(dataDir, 'projects.json'), 'utf8')
    .then((text) => JSON.parse(text).projects)
    .catch(() => []);
  const merged = await loadProjects(username, saved, profile.behanceOrder);
  await fillDescriptions(merged);
  // El feed solo trae las portadas de los 12 primeros; las demás se consultan una por una
  await Promise.all(merged.map(async (p) => { p.coverUrl ||= await coverFromEmbed(p.id); }));
  const now = new Set(merged.map((p) => p.id));
  const removed = saved.filter((p) => !now.has(p.id));
  if (removed.length) console.log(`Ya no son públicos en Behance: ${removed.map((p) => p.id).join(', ')}`);

  const projects = await Promise.all(merged.map(withCover));
  await fs.writeFile(
    path.join(dataDir, 'projects.json'),
    JSON.stringify({ username, syncedAt: new Date().toISOString(), projects }, null, 2) + '\n',
  );
  console.log(`${projects.length} proyectos sincronizados desde behance.net/${username}.`);
}

main().catch((error) => {
  console.warn(`La sincronización falló: ${error.message}. Se conserva la última versión.`);
});
