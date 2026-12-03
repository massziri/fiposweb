import {access} from '../../../lib/access';
import { NextResponse } from 'next/server';
import { catalogue, mutate, query, readSession, ready, sessionCookie, userId } from '../../../lib/operations';
export const dynamic = 'force-dynamic';
const fail = (error, status) => NextResponse.json({ error }, { status, headers: { 'Cache-Control': 'no-store' } });

export async function GET(req) {
  const user = await access(req.cookies, 'comptabilite').catch(() => null);if(user?.denied)return new Response(JSON.stringify({error:"Ce compte n’a pas accès à FIPOSWEB Comptabilité."}),{status:403,headers:{"content-type":"application/json"}});
  if (user?.role === "kitchen") return fail("Accès réservé au gérant.", 403);
  if (!user) return fail('Connexion requise.', 401);
  const owner = user.owner;
  try {
    const { result } = await query(`*[_type in ["fiposSale","fiposEntry"] && owner == "${owner}"] | order(createdAt desc)[0...200]{_id,_type,createdAt,label,kind,cents,table,lines}`);
    return NextResponse.json({ rows: result, catalogue }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return fail('Service indisponible.', 503);
  }
}

export async function POST(req) {
  if (!ready()) return fail('Le service n’est pas encore activé.', 503);
  const user = await access(req.cookies, 'comptabilite').catch(() => null);if(user?.denied)return new Response(JSON.stringify({error:"Ce compte n’a pas accès à FIPOSWEB Comptabilité."}),{status:403,headers:{"content-type":"application/json"}});
  if (user?.role === "kitchen") return fail("Accès réservé au gérant.", 403);
  if (!user) return fail('Connexion requise.', 401);
  if (req.headers.get('origin') !== req.nextUrl.origin || !req.headers.get('content-type')?.startsWith('application/json')) return fail('Origine ou format non autorisé.', 403);
  let data;
  try {
    const text = await req.text();
    if (text.length > 8192) return fail('Requête trop grande.', 413);
    data = JSON.parse(text);
  } catch {
    return fail('Format invalide.', 400);
  }
  if (!/^[0-9a-f-]{36}$/.test(data.id || '')) return fail('Référence invalide.', 400);
  const owner = user.owner;
  const createdAt = new Date().toISOString();
  let doc;
  if (data.action === 'sale') {
    if (!Number.isInteger(data.table) || data.table < 1 || data.table > 6 || !data.items || typeof data.items !== 'object' || Array.isArray(data.items)) return fail('Ticket invalide.', 400);
    const lines = [];
    for (const [id, quantity] of Object.entries(data.items)) {
      const product = catalogue.find((p) => p.id === id);
      if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) return fail('Article invalide.', 400);
      lines.push({ _key: id, name: product.name, quantity, unitCents: product.cents });
    }
    if (!lines.length) return fail('Le ticket est vide.', 400);
    doc = { _id: `fipos-sale-${data.id}`, _type: 'fiposSale', createdAt, owner, table: data.table, lines, cents: lines.reduce((sum, l) => sum + l.quantity * l.unitCents, 0) };
  } else if (data.action === 'entry') {
    const label = typeof data.label === 'string' ? data.label.trim() : '';
    if (!label || label.length > 120 || !['Vente', 'Achat'].includes(data.kind) || !Number.isSafeInteger(data.cents) || data.cents < 1 || data.cents > 1e9) return fail('Écriture invalide.', 400);
    doc = { _id: `fipos-entry-${data.id}`, _type: 'fiposEntry', createdAt, owner, label, kind: data.kind, cents: data.cents };
  } else return fail('Action inconnue.', 400);
  try {
    await mutate([{ createIfNotExists: doc }]);
    return NextResponse.json({ ok: true });
  } catch {
    return fail('L’enregistrement a échoué côté base de données. Vérifiez le journal avant de ressaisir.', 503);
  }
}
