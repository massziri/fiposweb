import {NextResponse} from 'next/server';
import {access,sameOrigin} from '../../../lib/access';
import {query,mutate} from '../../../lib/operations';
export const dynamic='force-dynamic';
const out=(b,s=200)=>NextResponse.json(b,{status:s,headers:{'Cache-Control':'no-store'}});
export async function GET(req){
 const a=await access(req.cookies);if(!a)return out({error:'Connexion requise.'},401);
 if(a.role==='kitchen')return out({error:'Accès réservé au gérant.'},403);
 try{const {result}=await query(`*[_type=="fiposContact"]|order(createdAt desc)[0...60]{_id,name,email,message,createdAt,emailed,read}`);return out({items:result});}catch{return out({error:'Demandes indisponibles.'},503);}
}
export async function POST(req){
 if(!sameOrigin(req))return out({error:'Requête non autorisée.'},403);
 const a=await access(req.cookies);if(!a)return out({error:'Connexion requise.'},401);
 let d;try{d=await req.json();}catch{return out({error:'Format invalide.'},400);}
 if(typeof d?.id!=='string'||!d.id.startsWith('fipos-contact-'))return out({error:'Demande invalide.'},400);
 try{await mutate([{patch:{id:d.id,set:{read:Boolean(d.read)}}}]);return out({ok:true});}catch{return out({error:'Mise à jour non confirmée.'},503);}
}
