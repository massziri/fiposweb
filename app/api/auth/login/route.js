import { NextResponse } from 'next/server';
import { makeSession, mutate, query, ready, sessionCookie, userId } from '../../../../lib/operations';
export const dynamic = 'force-dynamic';
const bad = (error, status) => NextResponse.json({ error }, { status });

export async function POST(req) {
  if (!ready()) return bad('Le service n’est pas encore activé.', 503);
  if (req.headers.get('origin') !== req.nextUrl.origin || !req.headers.get('content-type')?.startsWith('application/json')) return bad('Origine ou format non autorisé.', 403);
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
  const uid = userId(email);
  let hash, role, product;
  try {
    const { result } = await query(`*[_type == "fiposUser" && _id == "${uid}"][0]{passwordHash,role,disabled,product}`);
    hash = result?.disabled ? null : result?.passwordHash; role = result?.role; product = result?.product;
  } catch {
    return bad('Service indisponible.', 503);
  }
  const bcrypt = (await import('bcryptjs')).default;
  if (!hash || !(await bcrypt.compare(password, hash))) return bad('E-mail ou mot de passe incorrect.', 401);
  const app = data?.app === "comptabilite" ? "comptabilite" : "caisse";
  const own = role === "kitchen" ? "caisse" : product === "comptabilite" ? "comptabilite" : product === "both" ? app : "caisse";
  if (own !== app) {
    return bad(own === "comptabilite"
      ? "Ce compte est un compte Comptabilité. Connectez-vous depuis /comptabilite/login."
      : "Ce compte est un compte Caisse. Connectez-vous depuis /caisse/login.", 403);
  }
  const res = NextResponse.json({ ok: true, next: role === "kitchen" ? "/cuisine" : own === "comptabilite" ? "/comptabilite" : "/caisse" });
  res.cookies.set(sessionCookie, makeSession(email), { httpOnly: true, secure: true, sameSite: 'strict', path: '/', maxAge: 604800 });
  return res;
}
