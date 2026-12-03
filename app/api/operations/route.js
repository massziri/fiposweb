import { NextResponse } from 'next/server';
import { authorized, catalogue, configured, cookie, issue, mutate, query, same } from '../../../lib/operations';
export const dynamic = 'force-dynamic';
const reply = (body, status=200) => NextResponse.json(body,{status,headers:{'Cache-Control':'no-store'}});
const fail = (error,status) => reply({error},status);
const safe = () => fail('Le service est indisponible. Vérifiez le journal avant de ressaisir une opération.',503);
export async function GET(req) {
  if (!authorized(req.cookies.get(cookie)?.value)) return fail(configured()?'Connexion requise.':'Accès Sanity non activé.',configured()?401:503);
  try {
    const {result} = await query('*[_type in ["fiposSale","fiposEntry"]] | order(createdAt desc)[0...100]{_id,_type,createdAt,label,kind,cents,table,lines}');
    return reply({rows:result,catalogue});
  } catch { return safe(); }
}
export async function POST(req) {
  if (!configured()) return safe();
  if (req.headers.get('origin') !== req.nextUrl.origin || !req.headers.get('content-type')?.startsWith('application/json')) return fail('Origine ou format non autorisé.',403);
  let data;
  try { const text = await req.text(); if (text.length>8192) return fail('Requête trop grande.',413); data=JSON.parse(text); } catch { return fail('Format invalide.',400); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return fail('Format invalide.',400);
  if (data.action==='login') {
    if (typeof data.password!=='string' || !same(data.password,process.env.FIPOSWEB_ACCESS_PASSWORD)) return fail('Accès refusé.',401);
    const res=reply({ok:true}); res.cookies.set(cookie,issue(),{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/',maxAge:28800}); return res;
  }
  if (data.action==='logout') { const res=reply({ok:true}); res.cookies.delete(cookie); return res; }
  if (!authorized(req.cookies.get(cookie)?.value)) return fail('Connexion requise.',401);
  if (!/^[0-9a-f-]{36}$/.test(data.id || '')) return fail('Référence invalide.',400);
  const createdAt=new Date().toISOString();
  let doc;
  if (data.action==='sale') {
    if (!Number.isInteger(data.table) || data.table<1 || data.table>6 || !data.items || typeof data.items!=='object' || Array.isArray(data.items)) return fail('Ticket invalide.',400);
    const lines=[];
    for (const [id,quantity] of Object.entries(data.items)) {
      const p=catalogue.find(i=>i.id===id);
      if (!p || !Number.isInteger(quantity) || quantity<1 || quantity>99) return fail('Article invalide.',400);
      lines.push({_key:id,name:p.name,quantity,unitCents:p.cents});
    }
    if (!lines.length) return fail('Le ticket est vide.',400);
    doc={_id:`fipos-sale-${data.id}`,_type:'fiposSale',createdAt,table:data.table,lines,cents:lines.reduce((sum,l)=>sum+l.quantity*l.unitCents,0)};
  } else if (data.action==='entry') {
    const label=typeof data.label==='string'?data.label.trim():'';
    if (!label || label.length>120 || !['Vente','Achat'].includes(data.kind) || !Number.isSafeInteger(data.cents) || data.cents<1 || data.cents>1e9) return fail('Écriture invalide.',400);
    doc={_id:`fipos-entry-${data.id}`,_type:'fiposEntry',createdAt,label,kind:data.kind,cents:data.cents};
  } else return fail('Action inconnue.',400);
  try { await mutate([{createIfNotExists:doc}]); return reply({ok:true}); } catch { return safe(); }
}
