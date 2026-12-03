import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export const dataset = 'fiposweb-private';
export const project = '4u1x8e67';
const base = `https://${project}.api.sanity.io/v2024-01-01/data`;
const hex = (s) => createHash('sha256').update(s).digest();
export const same = (a,b) => timingSafeEqual(hex(a),hex(b));
export function configured() { return Boolean(process.env.SANITY_FIPOSWEB_TOKEN && process.env.FIPOSWEB_ACCESS_PASSWORD?.length >= 24 && process.env.FIPOSWEB_SESSION_SECRET?.length >= 32); }
const sign = (s) => createHmac('sha256', process.env.FIPOSWEB_SESSION_SECRET).update(s).digest('hex');
export function issue() { const expiry = `${Date.now()+8*3600000}`; return `${expiry}.${sign(expiry)}`; }
export function authorized(cookie='') { if (!configured()) return false; const [expiry,sig,...rest] = cookie.split('.'); return !rest.length && /^\d{13}$/.test(expiry) && Number(expiry)>Date.now() && !!sig && same(sig, sign(expiry)); }
export async function sanity(path, body) {
  const token = process.env.SANITY_FIPOSWEB_TOKEN;
  if (!token) throw new Error('missing configuration');
  const res = await fetch(`${base}/${path}`, { method: body ? 'POST' : 'GET', headers: { Authorization: `Bearer ${token}`, 'Content-Type':'application/json' }, body: body && JSON.stringify(body), cache:'no-store', signal:AbortSignal.timeout(8000) });
  if (!res.ok) throw Object.assign(new Error('Sanity request rejected'),{status:res.status});
  return res.json();
}
export const query = (q) => sanity(`query/${dataset}?query=${encodeURIComponent(q)}`);
export const mutate = (mutations) => sanity(`mutate/${dataset}?visibility=sync`,{mutations});
export const catalogue = [{id:'cafe',name:'Café',cents:1800},{id:'the',name:'Thé à la menthe',cents:2000},{id:'jus',name:'Jus d’orange',cents:2800},{id:'sandwich',name:'Sandwich',cents:4500},{id:'salade',name:'Salade',cents:5500},{id:'dessert',name:'Dessert',cents:3200}];
export const cookie = 'fiposweb_operations';
