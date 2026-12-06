import { NextResponse } from 'next/server';
import { ready } from '../../../../lib/operations';
import { createResetToken } from '../../../../lib/account';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 20;

const bad = (error, status = 400) => NextResponse.json({ ok: false, error }, { status });

const LABEL = {
  caisse: 'FIPOSWEB Caisse',
  comptabilite: 'FIPOSWEB Comptabilité',
};

const mailHtml = (link, product) => `<!doctype html><html lang="fr"><body style="margin:0;background:#f2f5f9;padding:24px;font-family:Arial,Helvetica,sans-serif;color:#0d1b2a;">
<div style="max-width:600px;margin:0 auto;background:#fff;border-radius:14px;overflow:hidden;border:1px solid #dde5ef;">
  <div style="background:#04182e;padding:22px 26px;">
    <span style="color:#fff;font-size:19px;font-weight:700;letter-spacing:.5px;">FIPOS<span style="color:#f0b64a;">WEB</span></span>
    <div style="color:#9bbfd8;font-size:11px;letter-spacing:2px;margin-top:4px;">TECHNOLOGY. BUSINESS. FINANCE.</div>
  </div>
  <div style="padding:26px;">
    <h1 style="font-size:20px;margin:0 0 14px;">Réinitialisation de votre mot de passe</h1>
    <p style="font-size:14px;line-height:1.6;margin:0 0 14px;">Bonjour,</p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 14px;">Une demande de réinitialisation a été faite pour votre compte <b>${product}</b>. Cliquez sur le bouton ci-dessous pour choisir un nouveau mot de passe.</p>
    <p style="text-align:center;margin:26px 0;">
      <a href="${link}" style="background:#1a6fd4;color:#fff;padding:13px 24px;border-radius:10px;text-decoration:none;font-weight:700;font-size:14px;">Choisir un nouveau mot de passe</a>
    </p>
    <p style="font-size:13px;line-height:1.6;color:#5b7288;margin:0 0 10px;">Ce lien est valable <b>1 heure</b> et ne peut servir qu'une seule fois.</p>
    <p style="font-size:13px;line-height:1.6;color:#5b7288;margin:0;">Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail : votre mot de passe actuel reste valable.</p>
  </div>
  <div style="background:#f6f8fb;padding:16px 26px;border-top:1px solid #e4ebf3;font-size:11px;color:#7d8fa3;">
    FIPOSWEB — <a href="https://fiposweb.vercel.app" style="color:#1a6fd4;">fiposweb.vercel.app</a>
  </div>
</div></body></html>`;

export async function POST(req) {
  if (!ready()) return bad('Le service n’est pas encore activé.', 503);
  if (req.headers.get('origin') !== req.nextUrl.origin || !req.headers.get('content-type')?.startsWith('application/json')) {
    return bad('Origine ou format non autorisé.', 403);
  }
  let data;
  try {
    const text = await req.text();
    if (text.length > 2048) return bad('Requête trop grande.', 413);
    data = JSON.parse(text);
  } catch {
    return bad('Format invalide.');
  }
  const email = typeof data?.email === 'string' ? data.email.trim().toLowerCase() : '';
  const app = data?.app === 'comptabilite' ? 'comptabilite' : 'caisse';
  const generic = {
    ok: true,
    message:
      'Si un compte existe pour cette adresse, un e-mail avec un lien de réinitialisation vient de partir. Vérifiez votre boîte de réception et vos indésirables.',
  };
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(email) || email.length > 200) return bad('Adresse e-mail invalide.');

  const key = process.env.RESEND_API_KEY;
  const from = process.env.CONTACT_FROM || 'FIPOSWEB <onboarding@resend.dev>';
  try {
    const created = await createResetToken(email);
    if (created && key) {
      const origin = new URL(req.url).origin;
      const link = `${origin}/${app}/reinitialiser?token=${created.token}&email=${encodeURIComponent(email)}`;
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from,
          to: [email],
          subject: `Réinitialisation de votre mot de passe — ${LABEL[app]}`,
          html: mailHtml(link, LABEL[app]),
          text: `Réinitialisation de votre mot de passe ${LABEL[app]}\n\n${link}\n\nCe lien est valable 1 heure et ne peut servir qu'une seule fois.\n\nFIPOSWEB — https://fiposweb.vercel.app`,
        }),
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) console.error('Auth: envoi refusé', res.status);
    }
  } catch (err) {
    console.error('Auth: réinitialisation indisponible', err?.message);
  }
  return NextResponse.json(generic);
}
