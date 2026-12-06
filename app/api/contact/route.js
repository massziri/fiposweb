import { contactHtml, contactLogo, logoCid } from "../../../lib/contactMail.js";

export const runtime = 'nodejs';

const fail = (message, status) => Response.json({ ok: false, message }, { status });

async function markSent(id, emailId) {
  try {
    await fetch('https://4u1x8e67.api.sanity.io/v2024-01-01/data/mutate/fiposweb-private', {
      method: 'POST', signal: AbortSignal.timeout(9000),
      headers: { Authorization: `Bearer ${process.env.SANITY_FIPOSWEB_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ mutations: [{ patch: { id, set: { emailed: true, emailId } } }] }),
    });
  } catch {}
}

export async function POST(req) {
  if (!req.headers.get('content-type')?.startsWith('application/json')) return fail('Format de demande invalide.', 415);
  if (Number(req.headers.get('content-length')) > 16384) return fail('Message trop long.', 413);
  const origin = req.headers.get('origin');
  if (origin && origin !== new URL(req.url).origin) return fail('Origine non autorisée.', 403);
  let data;
  try {
    const raw = await req.text();
    if (raw.length > 16384) return fail('Message trop long.', 413);
    data = JSON.parse(raw);
  } catch { return fail('Demande invalide.', 400); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return fail('Demande invalide.', 400);
  if (data._honey) return fail('Demande invalide.', 400);
  const trim = (key) => typeof data[key] === 'string' ? data[key].trim() : '';
  const name = trim('name'), email = trim('email'), message = trim('message');
  if (!name || name.length > 120 || email.length > 200 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) || !message || message.length > 3000) return fail('Vérifiez le nom, l’adresse e-mail et le message.', 400);

  // 1) La demande est toujours enregistrée (aucune perte, consultation possible).
  const token = process.env.SANITY_FIPOSWEB_TOKEN;
  let stored = false;
  const id = `fipos-contact-${crypto.randomUUID()}`;
  if (token) {
    const doc = {
      _type: 'fiposContact',
      _id: id,
      name, email, message,
      createdAt: new Date().toISOString(),
      emailed: false,
    };
    try {
      const res = await fetch('https://4u1x8e67.api.sanity.io/v2024-01-01/data/mutate/fiposweb-private', {
        method: 'POST', signal: AbortSignal.timeout(9000),
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ mutations: [{ create: doc }] }),
      });
      stored = res.ok;
      if (!res.ok) console.error('Contact: enregistrement refusé', res.status);
    } catch { console.error('Contact: enregistrement indisponible'); }
  }

  // 2) Envoi e-mail. Deux voies, dans l'ordre : SMTP (boîte existante) puis Resend.
  const { CONTACT_EMAIL, CONTACT_EMAIL_2, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  const recipients = [CONTACT_EMAIL, CONTACT_EMAIL_2].filter(Boolean);
  const body = `Nom : ${name}\nE-mail : ${email}\n\n${message}`;
  const received = new Date().toLocaleString("fr-FR", { timeZone: "Africa/Casablanca" });
  const html = contactHtml({ name, email, message, received });
  const subject = `Demande de devis FIPOSWEB — ${name}`;

  if (SMTP_HOST && SMTP_USER && SMTP_PASS && CONTACT_EMAIL) {
    try {
      const { default: nodemailer } = await import('nodemailer');
      const port = Number(SMTP_PORT) || 465;
      const transporter = nodemailer.createTransport({
        host: SMTP_HOST, port,
        secure: port === 465,
        auth: { user: SMTP_USER, pass: SMTP_PASS },
        connectionTimeout: 9000, greetingTimeout: 9000, socketTimeout: 12000,
      });
      const info = await transporter.sendMail({
        from: SMTP_FROM || SMTP_USER, to: recipients, replyTo: email, subject, text: body, html,
        attachments: [{ filename: "euro-dore.jpg", content: Buffer.from(contactLogo, "base64"), contentType: "image/jpeg", cid: logoCid }],
      });
      if (info?.accepted?.length) {
        if (token && stored) await markSent(id, String(info.messageId || 'smtp'));
        return Response.json({ ok: true, emailed: true, channel: 'smtp' });
      }
      console.error('Contact: SMTP sans destinataire accepté');
    } catch (e) { console.error('Contact: SMTP indisponible', e?.code || 'error'); }
  }

  const { RESEND_API_KEY, CONTACT_FROM } = process.env;
  if (RESEND_API_KEY && CONTACT_FROM && CONTACT_EMAIL) {
    try {
      let sentId = null;
      const refused = [];
      for (const to of recipients) {
        try {
          const res = await fetch('https://api.resend.com/emails', {
            method: 'POST', signal: AbortSignal.timeout(10000),
            headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ from: CONTACT_FROM, to: [to], reply_to: email, subject, text: body, html, attachments: [{ filename: "euro-dore.jpg", content: contactLogo, content_type: "image/jpeg", content_id: logoCid }] }),
          });
          const result = await res.json().catch(() => null);
          if (res.ok && typeof result?.id === 'string' && result.id.length) sentId = result.id;
          else refused.push(`${to}: ${res.status}`);
        } catch { refused.push(`${to}: indisponible`); }
      }
      if (sentId) {
        if (token && stored) await markSent(id, sentId);
        return Response.json({ ok: true, emailed: true, channel: 'resend' });
      }
      console.error('Contact: envoi refusé', refused.join(' | '));
    } catch { console.error('Contact: prestataire indisponible'); }
  }

  if (stored) return Response.json({ ok: true, emailed: false }, { status: 202 });
  return fail('Le service d’envoi est indisponible. Votre demande n’a pas été confirmée. Réessayez plus tard.', 502);
}
