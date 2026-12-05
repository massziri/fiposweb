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
  const siteUrl = 'https://fiposweb.vercel.app';
  const esc = (v) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const received = new Date().toLocaleString('fr-FR', { timeZone: 'Africa/Casablanca' });
  const html = `<!doctype html><html lang="fr"><body style="margin:0;padding:0;background:#eef4f9;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef4f9;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #d7e4f0;">
<tr><td style="background:#051322;padding:20px 28px;"><table role="presentation" width="100%"><tr>
<td style="width:52px;vertical-align:middle;"><img src="${siteUrl}/images/logo.png" width="40" height="40" alt="FIPOSWEB" style="display:block;border:0;"/></td>
<td style="vertical-align:middle;"><span style="color:#ffffff;font-size:18px;font-weight:bold;letter-spacing:1px;">FIPOSWEB</span><br/><span style="color:#9bbfd8;font-size:11px;letter-spacing:3px;">CAISSE &amp; COMPTABILIT&Eacute;</span></td>
</tr></table></td></tr>
<tr><td style="padding:28px;">
<h1 style="margin:0 0 6px;color:#0b2540;font-size:20px;">Nouvelle demande de devis</h1>
<p style="margin:0 0 18px;color:#5b7a96;font-size:14px;">Re&ccedil;ue le ${received} (heure du Maroc)</p>
<table role="presentation" width="100%" style="border-collapse:collapse;margin-bottom:18px;">
<tr><td style="padding:8px 0;color:#5b7a96;font-size:13px;width:110px;vertical-align:top;">Nom</td><td style="padding:8px 0;color:#0b2540;font-size:14px;font-weight:bold;">${esc(name)}</td></tr>
<tr><td style="padding:8px 0;color:#5b7a96;font-size:13px;vertical-align:top;">E-mail</td><td style="padding:8px 0;"><a href="mailto:${esc(email)}" style="color:#1170d8;font-size:14px;">${esc(email)}</a></td></tr>
</table>
<div style="border-left:3px solid #1170d8;background:#f4f9fe;padding:14px 16px;border-radius:0 10px 10px 0;color:#243b53;font-size:14px;line-height:1.6;white-space:pre-wrap;">${esc(message)}</div>
<p style="margin:22px 0 0;"><a href="mailto:${esc(email)}" style="display:inline-block;background:#1170d8;color:#ffffff;text-decoration:none;font-size:14px;font-weight:bold;padding:11px 22px;border-radius:8px;">R&eacute;pondre au client</a></p>
</td></tr>
<tr><td style="background:#f4f9fe;padding:18px 28px;border-top:1px solid #d7e4f0;">
<p style="margin:0;color:#5b7a96;font-size:12px;line-height:1.7;">FIPOSWEB &middot; Logiciels de caisse et de comptabilit&eacute;<br/>Pour r&eacute;pondre au client, r&eacute;pondez directement &agrave; cet e-mail : votre r&eacute;ponse lui parviendra (${esc(email)}).<br/>&copy; ${new Date().getFullYear()} FIPOSWEB &mdash; <a href="${siteUrl}" style="color:#1170d8;">fiposweb.vercel.app</a></p>
</td></tr>
</table></td></tr></table></body></html>`;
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
            body: JSON.stringify({ from: CONTACT_FROM, to: [to], reply_to: email, subject, text: body, html }),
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
