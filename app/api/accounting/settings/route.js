import { NextResponse } from 'next/server';
import { access, sameOrigin } from '../../../../lib/access';
import { readSession, sessionCookie, query, mutate } from '../../../../lib/operations';
import { normaliseCompany, companyProjection } from '../../../../lib/accountingSettings.mjs';
export const dynamic = 'force-dynamic';
const out = (data, status = 200) => NextResponse.json(data, {status, headers:{'Cache-Control':'no-store'}});
const allowed = a => a?.role === 'manager' && !a.denied;
const deny = a => out({error:a ? 'Accès gérant requis pour la comptabilité.' : 'Connexion requise.'}, a ? 403 : 401);
const companyId = a => `fipos-accounting-settings-${a.owner}`;
export async function GET(req) {
  const a = await access(req.cookies, 'comptabilite');
  if (!allowed(a)) return deny(a);
  try {
    const {result} = await query(`{"company":*[_id=="${companyId(a)}" && _type=="fiposAccountingSettings" && owner=="${a.owner}"][0]{${companyProjection}},"count":count(*[_type=="fiposAccounting" && owner=="${a.owner}" && coalesce(deleted,false)==false])}`);
    return out({company:normaliseCompany(result?.company ?? {}), sync:{email:readSession(req.cookies.get(sessionCookie)?.value)?.email, owner:a.owner, count:result?.count ?? 0, checkedAt:new Date().toISOString()}});
  } catch {return out({error:'Impossible de lire les paramètres de comptabilité.'},503);}
}
export async function POST(req) {
  const a = await access(req.cookies, 'comptabilite');
  if (!allowed(a)) return deny(a);
  if (!sameOrigin(req)) return out({error:'Requête non autorisée.'},403);
  let company;
  try {
    const text = await req.text();
    if (text.length > 4096) return out({error:'Requête trop grande.'},413);
    company = normaliseCompany(JSON.parse(text), true);
  } catch (err) {return out({error:err instanceof SyntaxError ? 'Paramètres invalides.' : err.message},400);}
  try {
    await mutate([{createOrReplace:{_id:companyId(a),_type:'fiposAccountingSettings',owner:a.owner,...company}}]);
    return out({company});
  } catch {return out({error:'Enregistrement non confirmé. Réessayez.'},503);}
}
