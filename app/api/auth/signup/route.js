import { NextResponse } from 'next/server';
import { makeSession, mutate, query, ready, sessionCookie, userId } from '../../../../lib/operations';
import { OWNER_EMAIL, TRIAL_DAYS, trialEnd } from '../../../../lib/account';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const bad = (error, status) => NextResponse.json({ ok: false, error }, { status });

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
    return bad('Format invalide.', 400);
  }
  const email = typeof data?.email === 'string' ? data.email.trim().toLowerCase() : '';
  const password = typeof data?.password === 'string' ? data.password : '';
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(email) || email.length > 200) return bad('Adresse e-mail invalide.', 400);
  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    return bad('Le mot de passe doit contenir au moins 8 caractères et au plus 72 octets.', 400);
  }
  const uid = userId(email);
  const app = data?.app === 'comptabilite' ? 'comptabilite' : 'caisse';
  try {
    const { result } = await query(`count(*[_type == "fiposUser" && _id == "${uid}"])`);
    if (result > 0) return bad('Un compte existe déjà avec cet e-mail. Connectez-vous.', 409);
  } catch {
    return bad('Service indisponible, compte non créé.', 503);
  }
  /* Essai de 30 jours à la création ; le compte propriétaire est à vie. */
  const now = Date.now();
  const lifetime = email === OWNER_EMAIL;
  const bcrypt = (await import('bcryptjs')).default;
  try {
    await mutate([
      {
        create: {
          _id: uid,
          _type: 'fiposUser',
          email,
          product: app,
          passwordHash: await bcrypt.hash(password, 10),
          createdAt: new Date(now).toISOString(),
          trialStartedAt: new Date(now).toISOString(),
          expiresAt: lifetime ? undefined : trialEnd(now),
          lifetime,
        },
      },
    ]);
  } catch {
    return bad('Service indisponible, compte non créé.', 503);
  }
  const res = NextResponse.json({
    ok: true,
    next: app === 'comptabilite' ? '/comptabilite' : '/caisse',
    lifetime,
    daysLeft: lifetime ? null : TRIAL_DAYS,
    trialDays: TRIAL_DAYS,
  });
  res.cookies.set(sessionCookie, makeSession(email), {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    path: '/',
    maxAge: 604800,
  });
  return res;
}
