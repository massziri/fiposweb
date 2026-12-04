import {access} from '../../../lib/access';
import { NextResponse } from 'next/server';
import { catalogue, mutate, query } from '../../../lib/operations';
export const dynamic = 'force-dynamic';
const out=(body,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'no-store'}});
const error=(message,status)=>out({error:message},status);
const projection='{_id,_rev,table,lines,pendingLines,cents,status,payment,payments,createdAt}';
const day=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Casablanca',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const ACTIVE=['ouvert','cuisine','pret','standby'];
const stockId=(owner,id)=>`fipos-stock-${owner}-${id}`;
export async function GET(req){
 const a=await access(req.cookies, 'caisse').catch(()=>null);if(a?.denied)return out({error:"Ce compte n’a pas accès à FIPOSWEB Caisse."},403);const owner=a?.owner; if(!owner)return error('Connexion requise.',401);
 if(a?.role==="kitchen")return error("Accès réservé au gérant.",403);
 try{const {result}=await query(`{"tickets":(*[_type=="fiposTicket" && owner=="${owner}" && status in ${JSON.stringify(ACTIVE)}]|order(_updatedAt desc)[0...50]${projection}),"sales":(*[_type=="fiposSale" && owner=="${owner}"]|order(createdAt desc)[0...200]${projection}),"customs":*[_type=="fiposProduct" && owner=="${owner}" && active==true]{_id,name,cents,category},"stock":*[_type=="fiposStock" && owner=="${owner}"]{_id,productId,quantity,threshold,costCents}}`);return out({tickets:result.tickets||[],sales:result.sales||[],stock:result.stock||[],catalogue:[...catalogue.map(c=>({...c})),...(result.customs||[]).map(c=>({id:c._id.replace("fipos-product-",""),name:c.name,cents:c.cents,category:c.category,custom:true,_rev:c._rev}))],day:day()});}catch(e){console.error('POS GET',e?.stack||e?.message);return error('Impossible de charger la caisse.',503);}
}
export async function POST(req){
 const a=await access(req.cookies, 'caisse').catch(()=>null);if(a?.denied)return out({error:"Ce compte n’a pas accès à FIPOSWEB Caisse."},403);const owner=a?.owner;if(!owner)return error('Connexion requise.',401);
 if(a?.role==="kitchen")return error("Accès réservé au gérant.",403);
 if(req.headers.get('origin')!==req.nextUrl.origin || !req.headers.get('content-type')?.startsWith('application/json'))return error('Requête non autorisée.',403);
 let data;try{const raw=await req.text();if(raw.length>8192)return error('Requête trop grande.',413);data=JSON.parse(raw);}catch{return error('Requête invalide.',400);}
 if(!data || !Number.isInteger(data.table)||data.table<0||data.table>6)return error('Table invalide.',400);
 const ticketId=`fipos-ticket-${owner}-${data.table}`;
 try{
 const {result:t}=await query(`*[_id=="${ticketId}" && owner=="${owner}"][0]{...,"rev":_rev}`);
 const active=t&&ACTIVE.includes(t.status);
 if((active?t.rev:null)!==(data.rev||null))return error("Le ticket a changé. Actualisez la caisse.",409);
 const now=new Date().toISOString();
 if(data.action==='save'||data.action==='add'){
  const adding=data.action==='add';
  if(adding&&!active)return error('Aucun ticket à compléter.',409);
  if(adding&&t.status==='ouvert')return error('Ce ticket n’est pas encore transmis.',409);
  if(!adding&&active&&t.status!=='ouvert')return error('Ce ticket a déjà été transmis en cuisine.',409);
  if(!data.items||typeof data.items!=='object'||Array.isArray(data.items))return error('Articles invalides.',400);
  const {result:customs}=await query(`*[_type=="fiposProduct" && owner=="${owner}" && active==true]{_id,name,cents}`);
  const all=[...catalogue,...(customs||[]).map(c=>({id:c._id.replace("fipos-product-",""),name:c.name,cents:c.cents}))];
  const lines=[];for(const [id,quantity] of Object.entries(data.items)){const p=all.find(x=>x.id===id);if(!p||!Number.isInteger(quantity)||quantity<1||quantity>99)return error('Quantité ou article invalide.',400);lines.push({_key:id,name:p.name,quantity,unitCents:p.cents});}
  if(!lines.length)return error('Le ticket est vide.',400);
  if(adding){
   const merge=(base,extra)=>{const result=base.map(l=>({...l}));for(const l of extra){const prior=result.find(x=>x._key===l._key);if(prior){if(prior.quantity+l.quantity>99)throw Object.assign(new Error('quantity'),{status:400});prior.quantity+=l.quantity;}else result.push(l);}return result;};
   const additions=lines.map(l=>({...l,...(t.lines.find(x=>x._key===l._key) ? (({name,unitCents})=>({name,unitCents}))(t.lines.find(x=>x._key===l._key)) : {})}));
   const merged=merge(t.lines,additions);
   const set={status:'cuisine',lines:merged,cents:merged.reduce((s,l)=>s+l.quantity*l.unitCents,0)};
   if(t.status==='pret'||t.status==='standby'||t.pendingLines) set.pendingLines=merge(t.pendingLines||[],additions);
   await mutate([{patch:{id:ticketId,ifRevisionID:t.rev,set}}]);
   return out({ok:true});
  }
  const set={status:'ouvert',pendingLines:null,payments:[],lines,cents:lines.reduce((s,l)=>s+l.quantity*l.unitCents,0),createdAt:active?t.createdAt:now};
  await mutate([t?{patch:{id:ticketId,ifRevisionID:t.rev,set}}:{create:{_id:ticketId,_type:'fiposTicket',owner,table:data.table,...set}}]);
 }else if(!active){return error('Aucun ticket ouvert sur cette table.',409);
 }else if(data.action==='send'&&t.status==='ouvert'){
  await mutate([{patch:{id:ticketId,ifRevisionID:t.rev,set:{status:'cuisine'}}}]);
 }else if(data.action==='ready'&&['cuisine','pret'].includes(t.status)){
  await mutate([{patch:{id:ticketId,ifRevisionID:t.rev,set:{status:'pret',pendingLines:null}}}]);
 }else if(data.action==='standby'&&ACTIVE.includes(t.status)){
  await mutate([{patch:{id:ticketId,ifRevisionID:t.rev,set:{status:'standby'}}}]);
 }else if(data.action==='restore'&&t.status==='standby'){
  await mutate([{patch:{id:ticketId,ifRevisionID:t.rev,set:{status:'pret'}}}]);
 }else if(data.action==='cancel'&&['ouvert','standby'].includes(t.status)){
  await mutate([{patch:{id:ticketId,ifRevisionID:t.rev,set:{status:'annule'}}}]);
 }else if(data.action==='pay'&&['especes','carte','autre'].includes(data.payment)){
  const already=(t.payments||[]).reduce((s,p)=>s+p.amount,0);
  const remaining=Math.max(0,t.cents-already);
  if(!remaining)return error('Ce ticket est déjà réglé.',409);
  const amount=Number.isInteger(data.amount)&&data.amount>0?Math.min(data.amount,remaining):remaining;
  const payments=[...(t.payments||[]),{amount,method:data.payment,at:now}];
  if(amount>=remaining){
   const sale={_id:`fipos-sale-${owner}-${t.rev}`, _type:'fiposSale',owner,table:t.table,createdAt:now,lines:t.lines,cents:t.cents,payment:data.payment,payments};
   const {result:stock}=await query(`*[_type=="fiposStock" && owner=="${owner}" && productId in ${JSON.stringify(t.lines.map(l=>l._key))}]{_id,productId,quantity}`);
   const mutations=[{patch:{id:ticketId,ifRevisionID:t.rev,set:{status:'paye',payments}}},{create:sale}];
   for(const l of t.lines){const row=stock.find(s=>s.productId===l._key);if(row)mutations.push({patch:{id:row._id,ifRevisionID:undefined,set:{quantity:Math.max(0,(row.quantity||0)-l.quantity)}}});}
   await mutate(mutations);
  }else{
   await mutate([{patch:{id:ticketId,ifRevisionID:t.rev,set:{payments,status:'standby'}}}]);
  }
 }else return error('Action non disponible pour ce ticket.',409);
 return out({ok:true});
 }catch(e){if(e.status===400&&e.message==='quantity')return error('Maximum de 99 unités par produit et par ticket.',400);return e.status===409?error('Le ticket a changé. Actualisez la caisse.',409):error('Enregistrement non confirmé. Actualisez avant de réessayer.',503);}
}
