import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  cookieName, cookieOptions, currentUser, issue,
} from '../../../../lib/leadpulse/auth';
import { countUsers, createUser, getUserByEmail, patchUser } from '../../../../lib/leadpulse/users';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 20;

const bad = (error, status = 400) => NextResponse.json({ ok: false, error }, { status });
const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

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
    const res = NextResponse.json({ ok: true, next: '/leadpulse', user: { name: user.name, email: user.email, role: user.role } });
    res.cookies.set(cookieName, issue({ id: user._id || user.id }), cookieOptions);
    return res;
  }

  if (action === 'signup') {
    let total = -1;
    try { total = await countUsers(); } catch { return bad('Service indisponible.', 503); }
    if (total === -1) return bad('Service indisponible.', 503);
    if (total > 0) return bad('L’inscription libre est fermée : demandez à votre Admin de créer votre compte depuis l’onglet « Comptes ».', 403);
    const name = str(data?.name, 120);
    const email = str(data?.email, 200).toLowerCase();
    const password = typeof data?.password === 'string' ? data.password : '';
    if (name.length < 2) return bad('Indiquez votre nom.');
    if (!EMAIL_RE.test(email)) return bad('Adresse e-mail invalide.');
    if (password.length < 10) return bad('Le mot de passe doit contenir au moins 10 caractères.');
    let existing = null;
    try { existing = await getUserByEmail(email); } catch { return bad('Service indisponible.', 503); }
    if (existing) return bad('Un compte existe déjà avec cet e-mail.');
    const bcrypt = (await import('bcryptjs')).default;
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await createUser({ name, email, passwordHash, role: 'admin' });
    const res = NextResponse.json({ ok: true, next: '/leadpulse', user: { name: user.name, email: user.email, role: 'admin' } });
    res.cookies.set(cookieName, issue({ id: user.id }), cookieOptions);
    return res;
  }

  if (action === 'change-password') {
    const store = await cookies();
    const me = await currentUser(store);
    if (!me) return bad('Connexion requise.', 401);
    const password = typeof data?.password === 'string' ? data.password : '';
    if (password.length < 10) return bad('Le mot de passe doit contenir au moins 10 caractères.');
    const bcrypt = (await import('bcryptjs')).default;
    await patchUser(me.id, { passwordHash: await bcrypt.hash(password, 10) });
    return NextResponse.json({ ok: true });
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
  const total = await countUsers().catch(() => -1);
  return NextResponse.json({
    ok: true,
    user: user ? { name: user.name, email: user.email, role: user.role } : null,
    canSignup: total === 0,
  });
}
