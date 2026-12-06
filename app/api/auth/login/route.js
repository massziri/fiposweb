import { NextResponse } from 'next/server';
import { makeSession, ready, sessionCookie } from '../../../../lib/operations';
import { accessState, accountOf, daysLeft, startTrialNow } from '../../../../lib/account';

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
  if (!email || !password) return bad('E-mail et mot de passe requis.', 400);

  let account;
  try {
    account = await accountOf(email);
  } catch {
    return bad('Service indisponible.', 503);
  }
  const bcrypt = (await import('bcryptjs')).default;
  const hash = account?.disabled ? null : account?.passwordHash;
  if (!hash || !(await bcrypt.compare(password, hash))) return bad('E-mail ou mot de passe incorrect.', 401);

  /* Licence : essai de 30 jours imposé côté serveur, compte propriétaire à vie. */
  let state = accessState(account);
  if (state.reason === 'expired' && !account.expiresAt) {
    /* compte créé avant les licences : l'essai démarre maintenant */
    try {
      const patch = await startTrialNow(account._id);
      state = accessState({ ...account, ...patch });
    } catch {
      /* la licence reste évaluée sur les champs existants */
    }
  }
  if (!state.ok) {
    return bad(
      state.reason === 'expired'
        ? 'Votre période d’essai de 30 jours est terminée. Contactez FIPOSWEB pour activer une licence.'
        : 'Ce compte est désactivé. Contactez FIPOSWEB.',
      403
    );
  }

  const app = data?.app === 'comptabilite' ? 'comptabilite' : 'caisse';
  const role = account.role;
  const own = role === 'kitchen' ? 'caisse' : account.product === 'comptabilite' ? 'comptabilite' : account.product === 'both' ? app : 'caisse';
  if (own !== app) {
    return bad(
      own === 'comptabilite'
        ? 'Ce compte est un compte Comptabilité. Connectez-vous depuis /comptabilite/login.'
        : 'Ce compte est un compte Caisse. Connectez-vous depuis /caisse/login.',
      403
    );
  }
  const res = NextResponse.json({
    ok: true,
    next: role === 'kitchen' ? '/cuisine' : own === 'comptabilite' ? '/comptabilite' : '/caisse',
    expiresAt: state.end || null,
    daysLeft: daysLeft(account),
    lifetime: Boolean(state.lifetime),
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
