import { NextResponse } from 'next/server';
import { AGENTS, authenticate, cookieName, cookieOptions, currentUser, issue, publicAgent } from '../../../../lib/leadpulse/auth';

export const dynamic = 'force-dynamic';

const bad = (error, status = 400) => NextResponse.json({ ok: false, error }, { status });

export async function POST(req) {
  if (req.headers.get('origin') !== req.nextUrl.origin || !req.headers.get('content-type')?.startsWith('application/json')) {
    return bad('Origine ou format non autorisé.', 403);
  }
  let data;
  try {
    const text = await req.text();
    if (text.length > 4096) return bad('Requête trop grande.', 413);
    data = JSON.parse(text);
  } catch {
    return bad('Format invalide.');
  }
  const user = authenticate(data?.email, data?.password);
  if (!user) return bad('E-mail ou mot de passe incorrect.', 401);
  const res = NextResponse.json({ ok: true, next: '/leadpulse', user });
  res.cookies.set(cookieName, issue(user), cookieOptions);
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true, next: '/leadpulse/login' });
  res.cookies.set(cookieName, '', { ...cookieOptions, maxAge: 0 });
  return res;
}

export async function GET() {
  const all = await import('next/headers');
  const store = await all.cookies();
  const user = currentUser(store);
  return NextResponse.json({ ok: true, user: user || null, demo: AGENTS.map((a) => ({ ...publicAgent(a), password: a.password })) });
}
