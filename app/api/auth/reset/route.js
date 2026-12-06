import { NextResponse } from 'next/server';
import { ready } from '../../../../lib/operations';
import { consumeResetToken } from '../../../../lib/account';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const bad = (error, status = 400) => NextResponse.json({ ok: false, error }, { status });

export async function POST(req) {
  if (!ready()) return bad('Le service n’est pas encore activé.', 503);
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
  const email = typeof data?.email === 'string' ? data.email.trim().toLowerCase() : '';
  const token = typeof data?.token === 'string' ? data.token : '';
  const password = typeof data?.password === 'string' ? data.password : '';
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(email)) return bad('Lien de réinitialisation invalide.');
  if (!token) return bad('Lien de réinitialisation invalide.');
  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    return bad('Le mot de passe doit contenir au moins 8 caractères et au plus 72 octets.');
  }
  const bcrypt = (await import('bcryptjs')).default;
  let done = false;
  try {
    done = await consumeResetToken(email, token, await bcrypt.hash(password, 10));
  } catch {
    return bad('Service indisponible.', 503);
  }
  if (!done) return bad('Ce lien est invalide ou a expiré. Demandez un nouvel e-mail de réinitialisation.');
  return NextResponse.json({ ok: true, message: 'Mot de passe mis à jour. Vous pouvez vous connecter.' });
}
