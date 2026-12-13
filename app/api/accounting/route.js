import {validAccountingId} from '../../../lib/accountingId';
import {NextResponse} from 'next/server';
import {access,sameOrigin} from '../../../lib/access';
import {query,mutate} from '../../../lib/operations';
import {randomUUID} from 'node:crypto';
const out=(b,s=200)=>NextResponse.json(b,{status:s,headers:{'Cache-Control':'no-store'}});
const fields='{_id,kind,label,reference,date,net,tax,total,rate,debit,credit,status,clientId,hasPhoto,journalCode}';
const text=(v,n)=>typeof v==='string'&&v.trim().length<=n?v.trim():'';
const account=v=>/^\d{2,12}$/.test(v||'');
const rates=[0,7,10,14,20];
export async function GET(req){try{
 const a=await access(req.cookies, 'comptabilite');if(a?.denied)return out({error:"Ce compte n’a pas accès à FIPOSWEB Comptabilité."},403);if(!a||a.role!=='manager')return out({error:'Accès gérant requis.'},a?403:401);
 const year=req.nextUrl.searchParams.get('year');if(!/^20\d{2}$/.test(year||''))return out({error:'Exercice invalide.'},400);
 const {result}=await query(`{"records":*[_type=="fiposAccounting" && owner=="${a.owner}" && coalesce(deleted,false)==false && (kind=="client" || (date >= "${year}-01-01" && date <= "${year}-12-31"))]|order(date desc)[0...501]${fields},"sales":*[_type=="fiposSale" && owner=="${a.owner}" && createdAt >= "${year}-01-01" && createdAt < "${Number(year)+1}-01-01"]|order(createdAt desc)[0...501]{_id,createdAt,table,cents,currency},"legacy":*[_type=="fiposEntry" && owner=="${a.owner}" && createdAt >= "${year}-01-01" && createdAt < "${Number(year)+1}-01-01"]|order(createdAt desc)[0...501]{_id,createdAt,kind,label,cents}}`);
 return out(result);
}catch{return out({error:'Comptabilité indisponible.'},503);}}
export async function POST(req){try{
 const a=await access(req.cookies, 'comptabilite');if(a?.denied)return out({error:"Ce compte n’a pas accès à FIPOSWEB Comptabilité."},403);if(!a||a.role!=='manager')return out({error:'Accès gérant requis.'},a?403:401);
 if(!sameOrigin(req))return out({error:'Requête non autorisée.'},403);
 const raw=await req.text();if(raw.length>2900000)return out({error:'Requête trop grande.'},413);
 let d;try{d=JSON.parse(raw);}catch{return out({error:'Format invalide.'},400);}
 if(!d||typeof d!=='object')return out({error:'Format invalide.'},400);
 if(d.action==='rename'){
  if(!validAccountingId(d.id||''))return out({error:'Référence invalide.'},400);
  const newName=text(d.label,120);
  if(!newName)return out({error:'Nom du client invalide.'},400);
  const {result}=await query(`*[_id=="${d.id}" && _type=="fiposAccounting" && owner=="${a.owner}" && kind=="client"][0]{_rev}`);
  if(!result)return out({error:'Client introuvable.'},404);
  await mutate([{patch:{id:d.id,ifRevisionID:result._rev,set:{label:newName}}}]);return out({ok:true});
 }
 if(['paid','unpaid','delete','edit'].includes(d.action)){
  if(!validAccountingId(d.id||''))return out({error:'Référence invalide.'},400);
  const {result}=await query(`*[_id=="${d.id}" && _type=="fiposAccounting" && owner=="${a.owner}" && coalesce(deleted,false)==false && kind in ["invoice","purchase","journal"]][0]{_rev,status,kind}`);
  if(!result)return out({error:'Document introuvable.'},404);
  let set;
  if(d.action==='delete')set={deleted:true};
  else if(d.action==='edit'){
   const label=text(d.label,120),reference=text(d.reference,60),date=d.date;
   if(!label||typeof date!=='string'||!/^20\d{2}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||!Number.isSafeInteger(d.net)||d.net<1||d.net>1e10)return out({error:'Libellé, date ou montant invalide.'},400);
   if(result.kind!=='journal'&&(!reference||!rates.includes(d.rate)))return out({error:'Référence ou TVA invalide.'},400);
   const rate=result.kind==='journal'?0:d.rate,tax=Math.round(d.net*rate/100);
   set={label,reference,date,net:d.net,rate,tax,total:d.net+tax};
  }else{
   if(result.kind==='journal')return out({error:'Cette écriture ne peut pas être réglée.'},400);
   set={status:d.action};
  }
  await mutate([{patch:{id:d.id,ifRevisionID:result._rev,set}}]);return out({ok:true});
 }
 const photo=d.photo;
 if((photo===undefined&&raw.length>4096)||(photo!==undefined&&(d.kind==='client'||typeof photo!=='string'||photo.length>2800000)))return out({error:'Image trop volumineuse ou invalide.'},400);
 const label=text(d.label,120),reference=text(d.reference,60),date=d.date;
 if(!label||!['client','invoice','purchase','journal'].includes(d.kind))return out({error:'Libellé ou type invalide.'},400);
 const doc={_id:`fipos-acc-${randomUUID()}`,_type:'fiposAccounting',owner:a.owner,kind:d.kind,label};
 if(d.kind!=='client'){
  if(typeof date!=='string'||!/^20\d{2}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||!Number.isSafeInteger(d.net)||d.net<1||d.net>1e10)return out({error:'Date ou montant invalide.'},400);
  Object.assign(doc,{date,reference,net:d.net});
  if(d.kind==='journal'){
   if(!account(d.debit)||!account(d.credit)||d.debit===d.credit)return out({error:'Renseignez deux comptes différents (2 à 12 chiffres).'},400);
   const journalCode=d.journalCode??'OD';
   if(!['VE','AC','BQ','CA','OD'].includes(journalCode))return out({error:'Journal invalide.'},400);
   Object.assign(doc,{debit:d.debit,credit:d.credit,journalCode});
  }else{
   if(!reference||!rates.includes(d.rate))return out({error:'Référence ou taux de TVA invalide.'},400);
   const tax=Math.round(d.net*d.rate/100);Object.assign(doc,{rate:d.rate,tax,total:d.net+tax,status:'unpaid'});
   if(d.kind==='invoice'){
    if(!validAccountingId(d.clientId||''))return out({error:'Sélectionnez un client.'},400);
    const {result}=await query(`*[_id=="${d.clientId}" && _type=="fiposAccounting" && owner=="${a.owner}" && kind=="client"][0]{_id}`);
    if(!result)return out({error:'Client introuvable.'},400);doc.clientId=result._id;
   }
  }
 }
 const mutations=[{create:doc}];
 if(photo!==undefined){
   const m=photo.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/);
   if(!m)return out({error:'Utilisez une image JPEG, PNG ou WebP.'},400);
   const bytes=Buffer.from(m[2],'base64');
   const hex=bytes.subarray(0,12).toString('hex');
   if(bytes.length<16||bytes.length>2097152||bytes.toString('base64')!==m[2]||!(m[1]==='jpeg'&&hex.startsWith('ffd8ff')||m[1]==='png'&&hex.startsWith('89504e470d0a1a0a')||m[1]==='webp'&&hex.startsWith('52494646')&&hex.endsWith('57454250')))return out({error:'Image invalide (2 Mo maximum).'},400);
   doc.hasPhoto=true;
   for(let n=0;n<m[2].length;n+=120000)mutations.push({create:{_id:`${doc._id}-photo-${n/120000}`,_type:'fiposAccountingPhoto',owner:a.owner,recordId:doc._id,part:n/120000,mime:`image/${m[1]}`,data:m[2].slice(n,n+120000)}});
 }
 await mutate(mutations);return out({ok:true,id:doc._id},201);
}catch{return out({error:'Enregistrement non confirmé. Vérifiez la liste avant de réessayer.'},503);}}
