import {NextResponse} from 'next/server';
import {access,sameOrigin} from '../../../lib/access';
import {query,mutate} from '../../../lib/operations';
export const dynamic='force-dynamic';
const out=(b,s=200)=>NextResponse.json(b,{status:s,headers:{'Cache-Control':'no-store'}});
const tz='Africa/Casablanca';
const dayOf=iso=>new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(iso));
const hourOf=iso=>Number(new Intl.DateTimeFormat('en-GB',{timeZone:tz,hour:'2-digit',hour12:false}).format(new Date(iso)));
const weekdayOf=iso=>new Intl.DateTimeFormat('fr-FR',{timeZone:tz,weekday:'long'}).format(new Date(iso));
const money0=n=>(n/100).toFixed(2);
async function guard(req){const a=await access(req.cookies,'caisse');if(a?.denied)return{err:out({error:"Ce compte n’a pas accès à FIPOSWEB Caisse."},403)};if(!a)return{err:out({error:'Connexion requise.'},401)};if(a.role==='kitchen')return{err:out({error:'Accès réservé au gérant.'},403)};return{a};}
export async function GET(req){
 const g=await guard(req);if(g.err)return g.err;const owner=g.a.owner;
 const type=req.nextUrl.searchParams.get('type')||'z';
 try{
  const {result:rows}=await query(`*[_type=="fiposSale" && owner=="${owner}"]|order(createdAt desc)[0...500]{_id,table,cents,payment,createdAt,lines,payments}`);
  const today=dayOf(new Date().toISOString());
  const dayRows=rows.filter(r=>dayOf(r.createdAt)===today);
  if(type==='csv'){
   const head='Date,Table,Produits,Total MAD,Moyen de paiement\n';
   const body=dayRows.map(r=>[new Date(r.createdAt).toLocaleString('fr-MA',{timeZone:tz}),r.table===0?'Comptoir':r.table,(r.lines||[]).map(l=>`${l.quantity}x ${l.name}`).join(' | ').replace(/,/g,';'),money0(r.cents),r.payment].join(',')).join('\n');
   return new Response(head+body,{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':`attachment; filename="journal-caisse-${today}.csv"`,'Cache-Control':'no-store'}});
  }
  if(type==='stats'){
   const products={};for(const r of rows)for(const l of r.lines||[])products[l.name]=(products[l.name]||0)+l.quantity*l.unitCents;
   const hours=Array.from({length:24},(_,h)=>({hour:h,cents:0}));for(const r of rows){const h=hourOf(r.createdAt);if(hours[h])hours[h].cents+=r.cents;}
   const days={};for(const r of rows){const d=dayOf(r.createdAt);days[d]=(days[d]||0)+r.cents;}
   const weekdays={};for(const r of rows){const w=weekdayOf(r.createdAt);weekdays[w]=(weekdays[w]||0)+r.cents;}
   const tickets=rows.length;
   const average=tickets?Math.round(rows.reduce((s,r)=>s+r.cents,0)/tickets):0;
   return out({top:Object.entries(products).map(([name,cents])=>({name,cents})).sort((a,b)=>b.cents-a.cents).slice(0,8),hours,days:Object.entries(days).sort().slice(-14).map(([d,cents])=>({date:d,cents})),weekdays:Object.entries(weekdays).map(([label,cents])=>({label,cents})),tickets,average,total:rows.reduce((s,r)=>s+r.cents,0)});
  }
  const byMethod={especes:0,carte:0,autre:0};
  for(const r of dayRows){const parts=r.payments?.length?r.payments:[{amount:r.cents,method:r.payment}];for(const p of parts)byMethod[p.method]=(byMethod[p.method]||0)+p.amount;}
  const {result:closures}=await query(`*[_type=="fiposClosure" && owner=="${owner}" && day=="${today}"]|order(createdAt desc)[0...5]{_id,day,cashCounted,cashExpected,difference,createdAt}`);
  return out({day:today,tickets:dayRows.length,total:dayRows.reduce((s,r)=>s+r.cents,0),byMethod,closures});
 }catch{return out({error:'Rapports indisponibles.'},503);}
}
export async function POST(req){
 if(!sameOrigin(req))return out({error:'Requête non autorisée.'},403);
 const g=await guard(req);if(g.err)return g.err;const owner=g.a.owner;
 let d;try{d=await req.json();}catch{return out({error:'Format invalide.'},400);}
 if(!Number.isInteger(d?.cashCounted)||d.cashCounted<0||d.cashCounted>99999999)return out({error:'Montant compté invalide.'},400);
 try{
  const today=dayOf(new Date().toISOString());
  const {result:rows}=await query(`*[_type=="fiposSale" && owner=="${owner}"]|order(createdAt desc)[0...500]{cents,payment,createdAt,payments}`);
  const dayRows=rows.filter(r=>dayOf(r.createdAt)===today);
  let cash=0;for(const r of dayRows){const parts=r.payments?.length?r.payments:[{amount:r.cents,method:r.payment}];for(const p of parts)if(p.method==='especes')cash+=p.amount;}
  const difference=d.cashCounted-cash;
  await mutate([{create:{_id:`fipos-closure-${owner}-${today}`, _type:'fiposClosure',owner,day:today,cashCounted:d.cashCounted,cashExpected:cash,difference,createdAt:new Date().toISOString()}}]);
  return out({ok:true,day:today,cashExpected:cash,difference});
 }catch{return out({error:'Clôture non confirmée.'},503);}
}
