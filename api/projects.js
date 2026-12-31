import fs from 'node:fs/promises';
import path from 'node:path';
import { loadProjects, fillDescriptions, coverKey } from '../lib/behance.mjs';

const readJson = async (file) => JSON.parse(await fs.readFile(path.join(process.cwd(), 'public/data', file), 'utf8'));

/* Proyectos en vivo: lo que hay hoy en Behance, con unos minutos de caché. */
export default async function handler(req, res) {
  try {
    const [profile, saved] = await Promise.all([readJson('profile.json'), readJson('projects.json')]);
    const merged = await fillDescriptions(await loadProjects(profile.behanceUsername, saved.projects, profile.behanceOrder), 3);
    const projects = merged.map(({ coverUrl, ...p }) => {
      const fresh = coverUrl && (!p.cover || p.coverKey !== coverKey(coverUrl));
      return { ...p, cover: fresh ? `api/cover?u=${encodeURIComponent(coverUrl)}` : p.cover ?? null };
    });
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
    res.status(200).json({ username: profile.behanceUsername, live: true, syncedAt: new Date().toISOString(), projects });
  } catch (error) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({ error: error.message });
  }
}
