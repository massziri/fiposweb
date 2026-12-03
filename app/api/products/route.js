import {NextResponse} from 'next/server';
import {access,sameOrigin} from '../../../lib/access';
import {mutate,query} from '../../../lib/operations';
const out=(b,s=200)=>NextResponse.json(b,{status:s,headers:{'Cache-Control':'no-store'}});
const CATS=['Boissons','Plats','Desserts'];
export async function GET(req){try{
 const a=await access(req.cookies, 'caisse').catch(()=>null);if(a?.denied)return out({error:"Ce compte n’a pas accès à FIPOSWEB Caisse."},403);
 if(!a)return out({error:'Connexion requise.'},401);
 if(a.role!=='manager')return out({error:'Accès gérant requis.'},403);
 const {result}=await query(`*[_type=="fiposProduct" && owner=="${a.owner}" && active==true]|order(name asc){_id,_rev,name,cents,category}`);
 return out({products:result});
}catch{return out({error:'Catalogue indisponible.'},503);}}
export async function POST(req){try{
 if(!sameOrigin(req))return out({error:'Requête non autorisée.'},403);
 const a=await access(req.cookies, 'caisse').catch(()=>null);if(a?.denied)return out({error:"Ce compte n’a pas accès à FIPOSWEB Caisse."},403);
 if(!a)return out({error:'Connexion requise.'},401);
 if(a.role!=='manager')return out({error:'Accès gérant requis.'},403);
 let d;try{d=await req.json();}catch{return out({error:'Format invalide.'},400);}
 if(!/^[0-9a-f-]{36}$/.test(d.id||''))return out({error:'Référence invalide.'},400);
 const docId=`fipos-product-${d.id}`;
 if(d.action==='create'){
  const name=typeof d.name==='string'?d.name.trim():'';
  if(!name||name.length>80)return out({error:'Nom de produit invalide (80 caractères maximum).'},400);
  if(!Number.isSafeInteger(d.cents)||d.cents<1||d.cents>1e8)return out({error:'Prix invalide.'},400);
  if(!CATS.includes(d.category))return out({error:'Catégorie invalide.'},400);
  const {result}=await query(`count(*[_id=="${docId}"])`);
  if(result)return out({error:'Ce produit existe déjà.'},409);
  await mutate([{create:{_id:docId,_type:'fiposProduct',owner:a.owner,name,cents:d.cents,category:d.category,active:true,createdAt:new Date().toISOString()}}]);
  return out({ok:true},201);
 }
 if(!['update','delete'].includes(d.action))return out({error:'Action inconnue.'},400);
 const {result:p}=await query(`*[_id=="${docId}" && owner=="${a.owner}"][0]{_rev,active}`);
 if(!p)return out({error:'Produit introuvable.'},404);
 if(d.action==='delete'){
  if(!p.active)return out({ok:true});
  await mutate([{patch:{id:docId,ifRevisionID:p._rev,set:{active:false}}}]);
  return out({ok:true});
 }
 const name=typeof d.name==='string'?d.name.trim():'';
 if(!name||name.length>80||!Number.isSafeInteger(d.cents)||d.cents<1||d.cents>1e8||!CATS.includes(d.category))return out({error:'Produit invalide.'},400);
 await mutate([{patch:{id:docId,ifRevisionID:p._rev,set:{name,cents:d.cents,category:d.category}}}]);
 return out({ok:true});
}catch(e){return out({error:'Opération non confirmée. Actualisez et réessayez.'},e.status===409?409:503);}}
