import { createHmac, timingSafeEqual } from 'node:crypto';

export const cookieName = 'leadpulse_session';

const secret = () => process.env.FIPOSWEB_SESSION_SECRET || '';

/* Comptes de démonstration LeadPulse MA (affichés sur l'écran de connexion). */
export const AGENTS = [
  { id: 'lp-u-1', name: 'Karim El Amrani', email: 'karim.elamrani@leadpulse.ma', password: 'Manager2026!', role: 'manager', city: 'Casablanca', phone: '+212 6 61 24 88 10' },
  { id: 'lp-u-2', name: 'Salma Benali', email: 'salma.benali@leadpulse.ma', password: 'Agent2026!', role: 'agent', city: 'Rabat', phone: '+212 6 62 71 03 44' },
  { id: 'lp-u-3', name: 'Youssef Chraibi', email: 'youssef.chraibi@leadpulse.ma', password: 'Agent2026!', role: 'agent', city: 'Marrakech', phone: '+212 6 63 45 92 17' },
  { id: 'lp-u-4', name: 'Imane Tazi', email: 'imane.tazi@leadpulse.ma', password: 'Agent2026!', role: 'agent', city: 'Casablanca', phone: '+212 6 64 18 55 02' },
];

export const publicAgent = (a) => ({ id: a.id, name: a.name, email: a.email, role: a.role, city: a.city });
export const agentById = (id) => AGENTS.find((a) => a.id === id) || null;

function safeEqual(a, b) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

const hmac = (payload) => createHmac('sha256', secret()).update(payload).digest('base64url');

export function issue(user) {
  const payload = Buffer.from(JSON.stringify({
    id: user.id, name: user.name, email: user.email, role: user.role, exp: Date.now() + 7 * 864e5,
  })).toString('base64url');
  return `${payload}.${hmac(payload)}`;
}

export function parse(value = '') {
  if (!secret() || typeof value !== 'string') return null;
  const [payload, signature] = value.split('.');
  if (!payload || !signature) return null;
  try {
    if (!safeEqual(signature, hmac(payload))) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (!data || typeof data.id !== 'string' || !(data.exp > Date.now())) return null;
    return { id: data.id, name: data.name, email: data.email, role: data.role === 'manager' ? 'manager' : 'agent' };
  } catch {
    return null;
  }
}

export function currentUser(cookies) {
  return parse(cookies?.get?.(cookieName)?.value || '');
}

export function authenticate(email, password) {
  const clean = String(email || '').trim().toLowerCase();
  const found = AGENTS.find((a) => a.email === clean);
  if (!found || typeof password !== 'string' || password.length !== found.password.length) return null;
  return safeEqual(password, found.password) ? publicAgent(found) : null;
}

export const cookieOptions = {
  httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 604800,
};
