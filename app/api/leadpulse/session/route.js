import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { cookies } from 'next/headers';
import {
  cookieName, cookieOptions, currentUser, issue, hasAccess,
} from '../../../../lib/leadpulse/auth';
import { createUser, getUserByEmail, patchUser, ownerId, lpUserId } from '../../../../lib/leadpulse/users';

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
