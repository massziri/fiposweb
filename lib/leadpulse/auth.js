import { createHmac, timingSafeEqual } from 'node:crypto';
import { getUserById, lpUserId } from './users';

export const cookieName = 'leadpulse_session';
export const ROLES = ['admin', 'gerant', 'agent'];
export const roleLabel = { admin: 'Admin', gerant: 'Gérant', agent: 'Agent téléprospecteur' };
export const isManagerRole = (r) => r === 'admin' || r === 'gerant';

const secret = () => process.env.FIPOSWEB_SESSION_SECRET || '';

function safeEqual(a, b) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

const hmac = (payload) => createHmac('sha256', secret()).update(payload).digest('base64url');

export function issue(user) {
  const payload = Buffer.from(JSON.stringify({ id: user.id, exp: Date.now() + 7 * 864e5 })).toString('base64url');
  return `${payload}.${hmac(payload)}`;
}

function parseToken(value = '') {
  if (!secret() || typeof value !== 'string') return null;
  const [payload, signature] = value.split('.');
  if (!payload || !signature) return null;
  try {
    if (!safeEqual(signature, hmac(payload))) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (!data || typeof data.id !== 'string' || !(data.exp > Date.now())) return null;
    return { id: data.id };
  } catch {
    return null;
  }
}

/* Le rôle est rechargé depuis la base à chaque requête : une désactivation
   ou un changement de rôle prend effet immédiatement. */
export async function currentUser(cookies) {
  const token = cookies?.get?.(cookieName)?.value || '';
  const parsed = parseToken(token);
  if (!parsed) return null;
  const doc = await getUserById(parsed.id);
  if (!doc || doc.disabled) return null;
  return {
    id: doc._id || parsed.id,
    name: doc.name,
    email: doc.email,
    role: ROLES.includes(doc.role) ? doc.role : 'agent',
  };
}

export const cookieOptions = {
  httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 604800,
};

export { lpUserId };
