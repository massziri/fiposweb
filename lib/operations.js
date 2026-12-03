import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export const dataset = 'fiposweb-private';
export const project = '4u1x8e67';
export const sessionCookie = 'fiposweb_session';
const base = `https://${project}.api.sanity.io/v2024-01-01/data`;

export function ready() {
  return Boolean(process.env.SANITY_FIPOSWEB_TOKEN && process.env.FIPOSWEB_SESSION_SECRET?.length >= 32);
}

const hmac = (payload) => createHmac('sha256', process.env.FIPOSWEB_SESSION_SECRET).update(payload).digest('base64url');
const safeEqual = (a, b) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export function makeSession(email) {
  const payload = Buffer.from(JSON.stringify({ email, exp: Date.now() + 7 * 864e5 })).toString('base64url');
  return `${payload}.${hmac(payload)}`;
}

export function readSession(value = '') {
  if (!ready()) return null;
  const [payload, signature] = value.split('.');
  if (!payload || !signature || !safeEqual(signature, hmac(payload))) return null;
  try {
    const { email, exp } = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return typeof email === 'string' && exp > Date.now() ? { email } : null;
  } catch {
    return null;
  }
}

export function userId(email) {
  return 'fipos-user-' + createHash('sha256').update(email).digest('hex').slice(0, 32);
}

export async function sanity(path, body) {
  const token = process.env.SANITY_FIPOSWEB_TOKEN;
  if (!token) throw Object.assign(new Error('missing token'), { status: 503 });
  const res = await fetch(`${base}/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
    cache: 'no-store',
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) throw Object.assign(new Error('Sanity request rejected'), { status: res.status });
  return res.json();
}

export const query = (q) => sanity(`query/${dataset}?query=${encodeURIComponent(q)}`);
export const mutate = (mutations) => sanity(`mutate/${dataset}?visibility=sync`, { mutations });

export const catalogue = [
  { id: 'cafe', name: 'Café', cents: 1800 },
  { id: 'the', name: 'Thé à la menthe', cents: 2000 },
  { id: 'jus', name: 'Jus d’orange', cents: 2800 },
  { id: 'sandwich', name: 'Sandwich', cents: 4500 },
  { id: 'salade', name: 'Salade', cents: 5500 },
  { id: 'dessert', name: 'Dessert', cents: 3200 },
];
