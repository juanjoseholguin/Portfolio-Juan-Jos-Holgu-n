/* Formulario de contacto de /marca: envía el mensaje al correo de Juan José con Resend. */
import { blocked } from './_guard.js';
const TO = process.env.CONTACT_TO || 'juanjoseholguindesign@gmail.com';
const FROM = process.env.CONTACT_FROM || 'holguín · portfolio <onboarding@resend.dev>';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'method' });
  if (blocked(req, res, { max: 5, minutes: 10 })) return;
  const key = process.env.RESEND_API_KEY;
  if (!key) return res.status(503).json({ ok: false, error: 'not_configured' });

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const name = String(body.name || '').trim().slice(0, 120);
  const email = String(body.email || '').trim().slice(0, 200);
  const msg = String(body.msg || '').trim().slice(0, 5000);
  if (body.site) return res.status(200).json({ ok: true }); // trampa para bots
  if (!name || !msg || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ ok: false, error: 'invalid' });

  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: FROM,
      to: [TO],
      reply_to: email,
      subject: `Let's start a story · ${name}`,
      text: `${msg}\n\n${name} · ${email}`,
      html: `<p style="font:16px/1.5 sans-serif;white-space:pre-wrap">${esc(msg)}</p><p style="font:14px sans-serif;color:#666">${esc(name)} · <a href="mailto:${esc(email)}">${esc(email)}</a></p>`,
    }),
  });
  if (!r.ok) {
    console.error('resend', r.status, await r.text());
    return res.status(502).json({ ok: false, error: 'send_failed' });
  }
  res.status(200).json({ ok: true });
}
