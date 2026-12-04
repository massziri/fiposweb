import {NextResponse} from 'next/server';
import {access,sameOrigin} from '../../../lib/access';
import {catalogue,query,mutate} from '../../../lib/operations';
export const dynamic='force-dynamic';
const out=(b,s=200)=>NextResponse.json(b,{status:s,headers:{'Cache-Control':'no-store'}});
const id=(owner,p)=>`fipos-stock-${owner}-${p}`;
async function guard(req){const a=await access(req.cookies,'caisse');if(a?.denied)return{err:out({error:"Ce compte n’a pas accès à FIPOSWEB Caisse."},403)};if(!a)return{err:out({error:'Connexion requise.'},401)};if(a.role==='kitchen')return{err:out({error:'Accès réservé au gérant.'},403)};return{a};}
export async function GET(req){
 const g=await guard(req);if(g.err)return g.err;const owner=g.a.owner;
 try{const {result}=await query(`{"stock":*[_type=="fiposStock" && owner=="${owner}"]{_id,productId,quantity,threshold,costCents},"customs":*[_type=="fiposProduct" && owner=="${owner}" && active==true]{_id,name,cents}}`);
  const products=[...catalogue,...(result.customs||[]).map(c=>({id:c._id.replace('fipos-product-',''),name:c.name,cents:c.cents}))];
  const items=products.map(p=>{const s=(result.stock||[]).find(x=>x.productId===p.id);return{id:p.id,name:p.name,cents:p.cents,quantity:s?.quantity??0,threshold:s?.threshold??5,costCents:s?.costCents??Math.round(p.cents*0.4),exists:Boolean(s)};});
  return out({items});}catch{return out({error:'Stock indisponible.'},503);}
}
export async function POST(req){
 if(!sameOrigin(req))return out({error:'Requête non autorisée.'},403);
 const g=await guard(req);if(g.err)return g.err;const owner=g.a.owner;
 let d;try{d=await req.json();}catch{return out({error:'Format invalide.'},400);}
 if(typeof d?.productId!=='string'||!d.productId)return out({error:'Produit invalide.'},400);
 const num=(v,def,min,max)=>Number.isInteger(v)&&v>=min&&v<=max?v:def;
 const doc={quantity:num(d.quantity,0,0,99999),threshold:num(d.threshold,5,0,9999),costCents:num(d.costCents,0,0,9999999)};
 try{const docId=id(owner,d.productId);const {result}=await query(`*[_id=="${docId}"][0]{_rev}`);
  await mutate([result?{patch:{id:docId,ifRevisionID:result._rev,set:doc}}:{create:{_id:docId,_type:'fiposStock',owner,productId:d.productId,...doc}}]);
  return out({ok:true,...doc});}catch{return out({error:'Enregistrement du stock non confirmé.'},503);}
}
