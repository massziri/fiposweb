import {access} from '../../../lib/access';
import { NextResponse } from 'next/server';
import { mutate, query, readSession, sessionCookie, userId } from '../../../lib/operations';
export const dynamic = 'force-dynamic';
const out = (body, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const fail = (error, status) => out({ error }, status);
const CURRENCIES = ['MAD', 'EUR', 'USD'];
const VAT_RATES = [0, 7, 10, 14, 20];
const defaults = { businessName: 'Mon établissement', currency: 'MAD', vatRate: 20, receiptHeader: 'Merci de votre visite !', receiptFooter: 'TVA incluse dans les prix affichés.', payments: { especes: true, carte: true, autre: true } };

export async function GET(req) {
  const user = await access(req.cookies, 'caisse').catch(() => null);if(user?.denied)return out({error:"Ce compte n’a pas accès à FIPOSWEB Caisse."},403);
  if (user?.role === "kitchen") return fail("Accès réservé au gérant.", 403);
  if (!user) return fail('Connexion requise.', 401);
  const id = `fipos-settings-${user.owner}`;
  try {
    const { result } = await query(`*[_id == "${id}"][0]{businessName,currency,vatRate,receiptHeader,receiptFooter,payments}`);
    return out({ settings: { ...defaults, ...(result || {}) }, _rev: result ? 'exists' : null });
  } catch {
    return fail('Impossible de charger les réglages.', 503);
  }
}

export async function POST(req) {
  const user = await access(req.cookies, 'caisse').catch(() => null);if(user?.denied)return out({error:"Ce compte n’a pas accès à FIPOSWEB Caisse."},403);
  if (user?.role === "kitchen") return fail("Accès réservé au gérant.", 403);
  if (!user) return fail('Connexion requise.', 401);
  if (req.headers.get('origin') !== req.nextUrl.origin || !req.headers.get('content-type')?.startsWith('application/json')) return fail('Requête non autorisée.', 403);
  let data;
  try {
    const raw = await req.text();
    if (raw.length > 4096) return fail('Requête trop grande.', 413);
    data = JSON.parse(raw);
  } catch {
    return fail('Requête invalide.', 400);
  }
  const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const businessName = str(data.businessName, 120);
  const receiptHeader = str(data.receiptHeader, 200);
  const receiptFooter = str(data.receiptFooter, 200);
  if (!businessName) return fail('Le nom de l’établissement est requis.', 400);
  if (!CURRENCIES.includes(data.currency)) return fail('Devise non prise en charge.', 400);
  if (!VAT_RATES.includes(data.vatRate)) return fail('Taux de TVA invalide (0, 7, 10, 14 ou 20 %).', 400);
  const payments = ['especes', 'carte', 'autre'].reduce((acc, key) => ({ ...acc, [key]: data.payments?.[key] === true }), {});
  if (!Object.values(payments).some(Boolean)) return fail('Sélectionnez au moins un mode de paiement.', 400);
  const owner = user.owner;
  const doc = { _id: `fipos-settings-${owner}`, _type: 'fiposSettings', owner, businessName, currency: data.currency, vatRate: data.vatRate, receiptHeader, receiptFooter, payments, updatedAt: new Date().toISOString() };
  try {
    await mutate([{ createOrReplace: doc }]);
    return out({ ok: true, settings: { ...defaults, ...doc } });
  } catch {
    return fail('Enregistrement non confirmé. Réessayez.', 503);
  }
}
