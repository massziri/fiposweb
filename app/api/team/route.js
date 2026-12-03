import {NextResponse} from 'next/server';
import bcrypt from 'bcryptjs';
import {access,sameOrigin} from '../../../lib/access';
import {query,mutate,userId} from '../../../lib/operations';
const out=(body,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'no-store'}});
export async function GET(req){try{
 const a=await access(req.cookies, 'caisse');if(a?.denied)return out({error:"Ce compte n’a pas accès à FIPOSWEB Caisse."},403);if(!a||a.role!=='manager')return out({error:'Accès gérant requis.'},a?403:401);
 const {result}=await query(`*[_type=="fiposUser" && role=="kitchen" && teamOwner=="${a.owner}"] | order(email asc){_id,email,disabled}`);return out({members:result});
}catch{return out({error:'Service indisponible.'},503);}}
export async function POST(req){try{
 if(!sameOrigin(req))return out({error:'Requête non autorisée.'},403);
 const a=await access(req.cookies, 'caisse');if(a?.denied)return out({error:"Ce compte n’a pas accès à FIPOSWEB Caisse."},403);if(!a||a.role!=='manager')return out({error:'Accès gérant requis.'},a?403:401);
 const raw=await req.text();if(raw.length>4096)return out({error:'Requête trop grande.'},413);
 let d;try{d=JSON.parse(raw);}catch{return out({error:'Format invalide.'},400);}
 if(d?.action==='disable'||d?.action==='enable'){
  if(!/^fipos-user-[a-f0-9]{32}$/.test(d.id||''))return out({error:'Compte invalide.'},400);
  const {result}=await query(`*[_id=="${d.id}" && role=="kitchen" && teamOwner=="${a.owner}"][0]{_rev}`);if(!result)return out({error:'Compte introuvable.'},404);
  await mutate([{patch:{id:d.id,ifRevisionID:result._rev,set:{disabled:d.action==='disable'}}}]);return out({ok:true});
 }
 if(d?.action!=='create')return out({error:'Action inconnue.'},400);
 const email=typeof d.email==='string'?d.email.trim().toLowerCase():'';
 const pw=typeof d.password==='string'?d.password:'';
 if(email.length>200||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||Buffer.byteLength(pw)>72||pw.length<12)return out({error:'E-mail valide et mot de passe de 12 caractères minimum (72 octets maximum) requis.'},400);
 const id=userId(email), {result}=await query(`count(*[_id=="${id}"])`);if(result)return out({error:'Cette adresse est déjà utilisée. Choisissez une autre adresse.'},409);
 await mutate([{create:{_id:id,_type:'fiposUser', product:'caisse',email,passwordHash:await bcrypt.hash(pw,12),role:'kitchen',teamOwner:a.owner,disabled:false,createdAt:new Date().toISOString()}}]);return out({ok:true},201);
}catch(e){return out({error:e.status===409?'Le compte existe déjà ou a été modifié.':'Opération non confirmée.'},e.status===409?409:503);}}
