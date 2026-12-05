import {access} from '../../../lib/access';
import { NextResponse } from 'next/server';
import { catalogue, mutate, query } from '../../../lib/operations';
export const dynamic = 'force-dynamic';
const out=(body,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'no-store'}});
const error=(message,status)=>out({error:message},status);
const projection='{_id,_rev,table,lines,pendingLines,cents,status,parkedFrom,payment,payments,createdAt}';
const day=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Casablanca',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const ACTIVE=['ouvert','cuisine','pret','standby'];
const stockId=(owner,id)=>`fipos-stock-${owner}-${id}`;
export async function GET(req){
 const a=await access(req.cookies, 'caisse').catch(()=>null);if(a?.denied)return out({error:"Ce compte n’a pas accès à FIPOSWEB Caisse."},403);const owner=a?.owner; if(!owner)return error('Connexion requise.',401);
 if(a?.role==="kitchen")return error("Accès réservé au gérant.",403);
 try{const {result}=await query(`{"tickets":(*[_type=="fiposTicket" && owner=="${owner}" && status in ${JSON.stringify(ACTIVE)}]|order(_updatedAt desc)${projection}),"sales":(*[_type=="fiposSale" && owner=="${owner}"]|order(createdAt desc)[0...200]${projection}),"customs":*[_type=="fiposProduct" && owner=="${owner}" && active==true]{_id,name,cents,category},"stock":*[_type=="fiposStock" && owner=="${owner}"]{_id,productId,quantity,threshold,costCents}}`);return out({tickets:result.tickets||[],sales:result.sales||[],stock:result.stock||[],catalogue:[...catalogue.map(c=>({...c})),...(result.customs||[]).map(c=>({id:c._id.replace("fipos-product-",""),name:c.name,cents:c.cents,category:c.category,custom:true,_rev:c._rev}))],day:day(),counterPrefix:`fipos-ticket-${owner}-0`});}catch(e){console.error('POS GET',e?.stack||e?.message);return error('Impossible de charger la caisse.',503);}
}
export async function POST(req){
 const a=await access(req.cookies, 'caisse').catch(()=>null);if(a?.denied)return out({error:"Ce compte n’a pas accès à FIPOSWEB Caisse."},403);const owner=a?.owner;if(!owner)return error('Connexion requise.',401);
 if(a?.role==="kitchen")return error("Accès réservé au gérant.",403);
 if(req.headers.get('origin')!==req.nextUrl.origin || !req.headers.get('content-type')?.startsWith('application/json'))return error('Requête non autorisée.',403);
 let data;try{const raw=await req.text();if(raw.length>8192)return error('Requête trop grande.',413);data=JSON.parse(raw);}catch{return error('Requête invalide.',400);}
 if(!data || !Number.isInteger(data.table)||data.table<0||data.table>6)return error('Table invalide.',400);
 const prefix=`fipos-ticket-${owner}-${data.table}`;
 const ticketId=data.ticketId??prefix;
 if(typeof ticketId!=='string'||(ticketId!==prefix&&(data.table!==0||!ticketId.startsWith(prefix+'-')||!/^[a-f0-9]{32}$/.test(ticketId.slice(prefix.length+1)))))return error('Ticket invalide.',400);
 try{
 const {result:t}=await query(`*[_id=="${ticketId}" && owner=="${owner}"][0]{...,"rev":_rev}`);
 const active=t&&ACTIVE.includes(t.status);
 if(t&&!active&&ticketId!==prefix)return error('Ce ticket est déjà clôturé.',409);
 if((active?t.rev:null)!==(data.rev||null))return error("Le ticket a changé. Actualisez la caisse.",409);
 const now=new Date().toISOString();
 const payWithItems=data.action==='pay' && data.items!==undefined;
 let finalLines=t?.lines;
 if(data.action==='save'||data.action==='add'||payWithItems){
  const adding=data.action==='add';
  if(adding&&!active)return error('Aucun ticket à compléter.',409);
  if(adding&&t.status==='ouvert')return error('Ce ticket n’est pas encore transmis.',409);
  if(!adding&&!payWithItems&&active&&t.status!=='ouvert')return error('Ce ticket a déjà été transmis en cuisine.',409);
  if(!data.items||typeof data.items!=='object'||Array.isArray(data.items))return error('Articles invalides.',400);
  const {result:customs}=await query(`*[_type=="fiposProduct" && owner=="${owner}" && active==true]{_id,name,cents}`);
  const all=[...catalogue,...(customs||[]).map(c=>({id:c._id.replace("fipos-product-",""),name:c.name,cents:c.cents}))];
  const lines=[];for(const [id,quantity] of Object.entries(data.items)){const p=all.find(x=>x.id===id);if(!p||!Number.isInteger(quantity)||quantity<1||quantity>99)return error('Quantité ou article invalide.',400);lines.push({_key:id,name:p.name,quantity,unitCents:p.cents});}
  if(!lines.length)return error('Le ticket est vide.',400);
  if(adding||(payWithItems&&active&&t.status!=='ouvert')){
   const merge=(base,extra)=>{const result=base.map(l=>({...l}));for(const l of extra){const prior=result.find(x=>x._key===l._key);if(prior){if(prior.quantity+l.quantity>99)throw Object.assign(new Error('quantity'),{status:400});prior.quantity+=l.quantity;}else result.push(l);}return result;};
   const additions=lines.map(l=>({...l,...(t.lines.find(x=>x._key===l._key) ? (({name,unitCents})=>({name,unitCents}))(t.lines.find(x=>x._key===l._key)) : {})}));
   const merged=merge(t.lines,additions);
   finalLines=merged;
   if(adding){const set={status:'cuisine',lines:merged,cents:merged.reduce((s,l)=>s+l.quantity*l.unitCents,0)};
   if(t.status==='pret'||t.status==='standby'||t.pendingLines) set.pendingLines=merge(t.pendingLines||[],additions);
   await mutate([{patch:{id:ticketId,ifRevisionID:t.rev,set}}]);
   return out({ok:true});}
  }else{finalLines=lines;}
  if(!payWithItems){const set={status:'ouvert',pendingLines:null,payments:[],lines,cents:lines.reduce((s,l)=>s+l.quantity*l.unitCents,0),createdAt:active?t.createdAt:now};
  await mutate([t?{patch:{id:ticketId,ifRevisionID:t.rev,set}}:{create:{_id:ticketId,_type:'fiposTicket',owner,table:data.table,...set}}]);return out({ok:true,ticketId});}
 }
 if(!active&&!payWithItems){return error('Aucun ticket ouvert sur cette table.',409);
 }else if(data.action==='send'&&t.status==='ouvert'){
  await mutate([{patch:{id:ticketId,ifRevisionID:t.rev,set:{status:'cuisine'}}}]);
 }else if(data.action==='ready'&&(['cuisine','pret'].includes(t.status)||t.status==='standby'&&t.parkedFrom==='cuisine')){
  await mutate([{patch:{id:ticketId,ifRevisionID:t.rev,set:{status:t.status==='standby'?'standby':'pret',parkedFrom:t.status==='standby'?'pret':null,pendingLines:null}}}]);
 }else if(data.action==='standby'&&t.status!=='standby'){
  await mutate([{patch:{id:ticketId,ifRevisionID:t.rev,set:{status:'standby',parkedFrom:t.status==='ouvert'?'pret':t.status}}}]);
 }else if(data.action==='restore'&&t.status==='standby'){
  await mutate([{patch:{id:ticketId,ifRevisionID:t.rev,set:{status:t.parkedFrom==='cuisine'?'cuisine':'pret'},unset:['parkedFrom']}}]);
 }else if(data.action==='cancel'&&['ouvert','standby','pret'].includes(t.status)&&!t.payments?.length){
  await mutate([{patch:{id:ticketId,ifRevisionID:t.rev,set:{status:'annule'}}}]);
 }else if(data.action==='pay'&&['especes','carte','autre'].includes(data.payment)){
  if(payWithItems&&data.amount!==undefined)return error('Enregistrez les articles avant un paiement partiel.',400);
  const cents=finalLines.reduce((s,l)=>s+l.quantity*l.unitCents,0);
  const already=(active?t.payments||[]:[]).reduce((s,p)=>s+p.amount,0);
  const remaining=Math.max(0,cents-already);
  if(data.expectedRemaining!==undefined&&data.expectedRemaining!==remaining)return error('Le montant a changé. Actualisez la caisse.',409);
  if(!remaining)return error('Ce ticket est déjà réglé.',409);
  if(data.amount!==undefined&&(!Number.isInteger(data.amount)||data.amount<=0||data.amount>remaining))return error('Montant de règlement invalide.',400);
  const amount=data.amount??remaining;
  const payments=[...(active?t.payments||[]:[]),{_key:crypto.randomUUID(),amount,method:data.payment,at:now}];
  if(amount>=remaining){
   const sale={_id:`fipos-sale-${owner}-${t?.rev??crypto.randomUUID()}`, _type:'fiposSale',owner,ticketId,table:data.table,createdAt:now,lines:finalLines,cents,payment:data.payment,payments};
   const {result:stock}=await query(`*[_type=="fiposStock" && owner=="${owner}" && productId in ${JSON.stringify(finalLines.map(l=>l._key))}]{_id,productId,quantity}`);
   const set={status:'paye',payments,lines:finalLines,cents,createdAt:active?t.createdAt:now,pendingLines:null,parkedFrom:null};
   const mutations=[t?{patch:{id:ticketId,ifRevisionID:t.rev,set}}:{create:{_id:ticketId,_type:'fiposTicket',owner,table:data.table,...set}},{create:sale}];
   for(const l of finalLines){const row=stock.find(s=>s.productId===l._key);if(row)mutations.push({patch:{id:row._id,ifRevisionID:undefined,set:{quantity:Math.max(0,(row.quantity||0)-l.quantity)}}});}
   await mutate(mutations);
  }else{
   await mutate([{patch:{id:ticketId,ifRevisionID:t.rev,set:{payments,status:t.status==='ouvert'?'pret':t.status}}}]);
  }
 }else return error('Action non disponible pour ce ticket.',409);
 return out({ok:true});
 }catch(e){if(e.status===400&&e.message==='quantity')return error('Maximum de 99 unités par produit et par ticket.',400);return e.status===409?error('Le ticket a changé. Actualisez la caisse.',409):error('Enregistrement non confirmé. Actualisez avant de réessayer.',503);}
}
