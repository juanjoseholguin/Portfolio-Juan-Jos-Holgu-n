/* Frena abusos: solo acepta peticiones del propio sitio y limita cuántas hace cada IP. */
const seen = new Map();
export function blocked(req, res, { max, minutes }) {
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  let from = '';
  try { from = new URL(req.headers.origin || req.headers.referer || '').host; } catch { /* sin origen */ }
  if (!from || from !== host) { res.status(403).json({ ok: false, error: 'origin' }); return true; }
  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const now = Date.now();
  if (seen.size > 5000) seen.clear();
  const hits = (seen.get(ip) || []).filter((t) => now - t < minutes * 60000);
  hits.push(now);
  seen.set(ip, hits);
  if (hits.length > max) { res.status(429).json({ ok: false, error: 'slow_down' }); return true; }
  return false;
}
