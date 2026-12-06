import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { cookies } from 'next/headers';
import {
  cookieName, cookieOptions, currentUser, issue, hasAccess,
} from '../../../../lib/leadpulse/auth';
import { createUser, getUserByEmail, patchUser, ownerId, lpUserId, createResetToken, consumeResetToken } from '../../../../lib/leadpulse/users';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 20;

const bad = (error, status = 400) => NextResponse.json({ ok: false, error }, { status });
const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

function requestIp(req) {
  if (process.env.VERCEL !== '1') return null;
  const ip = req.headers.get('x-vercel-forwarded-for')?.split(',')[0].trim();
  return ip && isIP(ip) ? ip : null;
}
export async function POST(req) {
  if (req.headers.get('origin') !== req.nextUrl.origin || !req.headers.get('content-type')?.startsWith('application/json')) {
    return bad('Origine ou format non autorisé.', 403);
  }
  let data;
  try {
    const text = await req.text();
    if (text.length > 8192) return bad('Requête trop grande.', 413);
    data = JSON.parse(text);
  } catch {
    return bad('Format invalide.');
  }
  if (!process.env.FIPOSWEB_SESSION_SECRET) return bad('Service indisponible.', 503);
  const action = str(data?.action, 30);

  if (action === 'login') {
    const email = str(data?.email, 200).toLowerCase();
    const password = typeof data?.password === 'string' ? data.password : '';
    if (!EMAIL_RE.test(email) || !password) return bad('E-mail et mot de passe requis.');
    let user = null;
    try { user = await getUserByEmail(email); } catch { return bad('Service indisponible.', 503); }
    if (!user || user.disabled) return bad('E-mail ou mot de passe incorrect.', 401);
    const bcrypt = (await import('bcryptjs')).default;
    const okHash = typeof user.passwordHash === 'string' && user.passwordHash.length > 20;
    if (!okHash || !(await bcrypt.compare(password, user.passwordHash))) {
      return bad('E-mail ou mot de passe incorrect.', 401);
    }
    if (!process.env.FIPOSWEB_SESSION_SECRET) return bad('Service indisponible.', 503);
    if (!(await hasAccess(user))) return bad('Compte suspendu ou licence expirée. Contactez FIPOSWEB.', 403);
    const ip = requestIp(req);
    try { await patchUser(user._id, {lastLoginAt:new Date().toISOString(), ...(ip ? {lastIp:ip} : {})}); } catch {}
    const res = NextResponse.json({ ok: true, next: '/leadpulse', user: { name: user.name, email: user.email, role: user.role } });
    res.cookies.set(cookieName, issue({ id: user._id || user.id }), cookieOptions);
    return res;
  }

  if (action === 'signup') {
    const name = str(data?.name, 120);
    const email = str(data?.email, 200).toLowerCase();
    const password = typeof data?.password === 'string' ? data.password : '';
    if (name.length < 2) return bad('Indiquez votre nom.');
    if (!EMAIL_RE.test(email)) return bad('Adresse e-mail invalide.');
    if (password.length < 10 || Buffer.byteLength(password) > 72) return bad('Le mot de passe doit contenir au moins 10 caractères.');
    let existing = null;
    try { existing = await getUserByEmail(email); } catch { return bad('Service indisponible.', 503); }
    if (existing) return bad('Un compte existe déjà avec cet e-mail.');
    const bcrypt = (await import('bcryptjs')).default;
    const passwordHash = await bcrypt.hash(password, 10);
    if (ownerId() === lpUserId(email)) return bad('Cette adresse est réservée.', 409);
    let user;
    try { user = await createUser({name,email,passwordHash,role:'admin',workspace:randomUUID(),lastIp:requestIp(req)}); }
    catch (e) { return bad(e.status === 409 ? 'Ce compte existe déjà.' : 'Inscription momentanément indisponible.', e.status === 409 ? 409 : 503); }
    const res = NextResponse.json({ ok: true, next: '/leadpulse', user: { name: user.name, email: user.email, role: 'admin' } });
    res.cookies.set(cookieName, issue({ id: user.id }), cookieOptions);
    return res;
  }

  if (action === 'change-password') {
    const store = await cookies();
    const me = await currentUser(store);
    if (!me) return bad('Connexion requise.', 401);
    const password = typeof data?.password === 'string' ? data.password : '';
    if (password.length < 10 || Buffer.byteLength(password) > 72) return bad('Le mot de passe doit contenir au moins 10 caractères.');
    const bcrypt = (await import('bcryptjs')).default;
    await patchUser(me.id, { passwordHash: await bcrypt.hash(password, 10) });
    return NextResponse.json({ ok: true });
  }

  if (action === 'forgot-password') {
    const email = str(data?.email, 200).toLowerCase();
    // Réponse identique que le compte existe ou non (pas d'énumération d'adresses).
    if (EMAIL_RE.test(email)) {
      try {
        const created = await createResetToken(email);
        if (created) {
          const link = `${new URL(req.url).origin}/leadpulse/reinitialiser?token=${created.token}&email=${encodeURIComponent(email)}`;
          const { RESEND_API_KEY, CONTACT_FROM } = process.env;
          if (RESEND_API_KEY && CONTACT_FROM) {
            await fetch('https://api.resend.com/emails', {
              method: 'POST', signal: AbortSignal.timeout(10000),
              headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
              body: JSON.stringify({
                from: CONTACT_FROM, to: [email],
                subject: 'Réinitialisation de votre mot de passe LeadPulse MA',
                text: `Pour choisir un nouveau mot de passe, ouvrez ce lien (valable 1 heure) : ${link}`,
                html: `<!doctype html><html lang="fr"><body style="font-family:Arial,Helvetica,sans-serif;background:#f5f7fb;padding:24px;"><div style="max-width:560px;margin:auto;background:#fff;border-radius:12px;padding:24px;"><h2 style="margin-top:0;">Réinitialisation du mot de passe</h2><p>Bonjour,</p><p>Vous avez demandé la réinitialisation du mot de passe de votre espace LeadPulse MA. Cliquez sur le bouton ci-dessous pour en choisir un nouveau. Ce lien est valable <b>1 heure</b> et ne peut être utilisé qu'une seule fois.</p><p style="text-align:center;margin:24px 0;"><a href="${link}" style="background:#4f46e5;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;">Choisir un nouveau mot de passe</a></p><p style="color:#7b8aa1;font-size:13px;">Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail : votre mot de passe actuel reste valable.</p><p style="color:#7b8aa1;font-size:13px;">FIPOSWEB — <a href="https://fiposweb.vercel.app">fiposweb.vercel.app</a></p></div></body></html>`,
              }),
            }).catch(() => {});
          } else {
            console.error('Reset: envoi impossible (RESEND_API_KEY ou CONTACT_FROM manquant)');
          }
        }
      } catch { console.error('Reset: création de jeton impossible'); }
    }
    return NextResponse.json({ ok: true, message: 'Si un compte existe pour cette adresse, un e-mail avec un lien de réinitialisation vient de partir. Vérifiez votre boîte de réception et vos indésirables.' });
  }

  if (action === 'reset-password') {
    const email = str(data?.email, 200).toLowerCase();
    const token = str(data?.token, 200);
    const password = typeof data?.password === 'string' ? data.password : '';
    if (!EMAIL_RE.test(email) || !token) return bad('Lien de réinitialisation invalide.');
    if (password.length < 10 || Buffer.byteLength(password) > 72) return bad('Le mot de passe doit contenir au moins 10 caractères.');
    const bcrypt = (await import('bcryptjs')).default;
    const passwordHash = await bcrypt.hash(password, 10);
    let done = false;
    try { done = await consumeResetToken(email, token, passwordHash); } catch { return bad('Service indisponible.', 503); }
    if (!done) return bad('Ce lien est invalide ou a expiré. Demandez un nouvel e-mail de réinitialisation.', 400);
    return NextResponse.json({ ok: true, message: 'Mot de passe mis à jour. Vous pouvez vous connecter.' });
  }

  return bad('Action inconnue.');
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true, next: '/leadpulse/login' });
  res.cookies.set(cookieName, '', { ...cookieOptions, maxAge: 0 });
  return res;
}

export async function GET() {
  const store = await cookies();
  const user = await currentUser(store);
  return NextResponse.json({
    ok: true,
    user: user ? { name: user.name, email: user.email, role: user.role } : null,
    canSignup: true,
  });
}
