'use client';
import {useEffect,useState} from 'react';
import SettingsPanel from './SettingsPanel';
import ProductManager from './ProductManager';
import Team from './Team';
import Stock from './Stock';
import Reports from './Reports';
import Messages from './Messages';
const money=n=>new Intl.NumberFormat('fr-MA',{style:'currency',currency:'MAD'}).format(n/100);
const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Casablanca',year:'numeric',month:'2-digit',day:'2-digit'});
const names={ouvert:'Ouvert',cuisine:'En cuisine',pret:'Prêt',standby:'En attente',especes:'Espèces',carte:'Carte',autre:'Autre'};
const ticketRef=t=>t._id.split('-').at(-1).slice(-6).toUpperCase();
const inKitchen=t=>['cuisine','pret'].includes(t.status)||t.status==='standby'&&t.parkedFrom==='cuisine';
const category=p=>p.category||(['cafe','the','jus'].includes(p.id)?'Boissons':p.id==='dessert'?'Desserts':'Plats');
const PAL=['linear-gradient(145deg,#22b2ff,#0b62c4)','linear-gradient(145deg,#22d98a,#0a7a55)','linear-gradient(145deg,#ffa32b,#d06208)','linear-gradient(145deg,#9b6bff,#5a2bd9)','linear-gradient(145deg,#ff4d75,#a3123a)','linear-gradient(145deg,#3fa0ff,#1d5fd0)'];
export default function CashRegister(){
 const [d,D]=useState(null),[tab,T]=useState('Salle'),[table,A]=useState(1),[counterId,CI]=useState(null),[items,I]=useState({}),[cat,C]=useState('Tous'),[search,S]=useState(''),[payment,P]=useState('especes'),[busy,B]=useState(false),[msg,M]=useState(''),[cfg,CFG]=useState(null),[cash,K]=useState(''),[parts,PT]=useState(2),[splitMode,SM]=useState('parts');
 async function load(){const r=await fetch('/api/pos',{cache:'no-store'});if(r.status===401){window.location.replace('/caisse/login?next=%2Fcaisse');throw Error('Connexion requise.');}const j=await r.json();if(!r.ok)throw Error(j.error);D(j);return j;}
 useEffect(()=>{load().then(data=>{const t=data.tickets.find(t=>t.table===1&&t.status==='ouvert');if(t)I(Object.fromEntries(t.lines.map(l=>[l._key,l.quantity])));}).catch(e=>M(e.message));},[]);
 useEffect(()=>{fetch('/api/settings',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(j?.settings)CFG(j.settings);}).catch(()=>{});},[]);
 const money2=n=>new Intl.NumberFormat('fr-MA',{style:'currency',currency:cfg?.currency||'MAD'}).format(n/100);
 const findTicket=(data,n,id)=>data?.tickets.find(t=>n===0?t.table===0&&t._id===id:t.table===n);
 const current=findTicket(d,table,counterId);
 const today=d?.sales.filter(s=>date.format(new Date(s.createdAt))===d.day)||[];
 const sum=today.reduce((s,t)=>s+t.cents,0);
 const locked=Boolean(current&&current.status!=='ouvert');
 const sentLines=locked?current.lines:[];
 const draftLines=(d?.catalogue||[]).filter(p=>items[p.id]>0).map(p=>({_key:p.id,name:p.name,unitCents:(locked?current.lines.find(l=>l._key===p.id)?.unitCents:undefined)??p.cents,quantity:items[p.id]}));
 const total=[...sentLines,...draftLines].reduce((s,p)=>s+p.unitCents*p.quantity,0);
 const paid=(current?.payments||[]).reduce((s,p)=>s+p.amount,0);
 const remaining=Math.max(0,total-paid);
 const vat=cfg?.vatRate??20;
 const ht=total/(1+vat/100);
 const give=Math.round(Number(cash.replace(',','.'))*100)||0;
 const change=payment==='especes'&&give>0?give-remaining:0;
 const alerts=(d?.stock||[]).filter(s=>Number.isInteger(s.quantity)&&s.quantity<=(s.threshold??5));
 const label=table===0?(current?`Comptoir #${ticketRef(current)}`:'Nouveau ticket comptoir'):`Table ${table}`;
 const state=t=>t?(t.status==='pret'?'ready':t.status==='standby'?'standby':'busy'):'free';
 function choose(n,data=d,id=null){if(n===null)return;A(n);CI(n===0?id:null);const t=findTicket(data,n,id);I(Object.fromEntries((t?.status==='ouvert'?t.lines:[]).map(l=>[l._key,l.quantity])));T('Caisse');M('');K('');}
 function switchTicket(n,id=null){if(draftLines.length&&(!current||locked||JSON.stringify(items)!==JSON.stringify(Object.fromEntries(current.lines.map(l=>[l._key,l.quantity]))))&&!confirm('Quitter ce panier sans enregistrer les modifications ?'))return;choose(n,d,id);}
 async function request(action,n,rev,extra={}){const r=await fetch('/api/pos',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,table:n,rev,...extra})});const j=await r.json();if(!r.ok)throw Error(j.error);return j;}
 async function perform(action,n=table,extra={}){B(true);M('');try{
  let id=n===0?(extra.ticketId??counterId):null;
  let t=findTicket(d,n,id);
  if(n===0&&!id)id=`${d.counterPrefix}-${crypto.randomUUID().replaceAll('-','')}`;
  const target=id?{ticketId:id}:{};
  const payload=Object.fromEntries(Object.entries(items).filter(([,q])=>q>0));
  if(action==='save'||action==='send'||(action==='standby'&&!locked)){
   if(!Object.keys(payload).length&&!t){M('Ajoutez au moins un article.');B(false);return;}
   if(Object.keys(payload).length)await request('save',n,t?._rev||null,{...target,items:payload});
   const fresh0=await load();t=findTicket(fresh0,n,id);
   if(action!=='save'&&t)await request(action,n,t._rev,target);
  }else if(action==='add'){await request('add',n,t?._rev||null,{...target,items:payload});}
  else{await request(action,n,t?._rev||null,{...target,...(action==='pay'?{payment,expectedRemaining:remaining,...(extra.amount!==undefined?{amount:extra.amount}:Object.keys(payload).length?{items:payload}:{})}:{})});}
  const fresh=await load();
  if(action==='save'||action==='send'){if(tab==='Caisse')choose(n,fresh,id);else{I({});}}
  else if(action!=='ready'){I({});K('');
   if(action==='standby'){if(n===0)choose(0,fresh);else T('Salle');}
   else if(action==='restore')choose(n,fresh,id);
   else if(n===0&&action==='pay')CI(findTicket(fresh,n,id)?id:null);
  }
  M({add:'Complément transmis à la cuisine.',standby:'Ticket mis en attente. Sélectionnez-le pour le reprendre.',restore:'Ticket repris : articles restaurés dans le panier.',save:'Ticket enregistré.',send:'Ticket transmis à la cuisine.',ready:'Ticket marqué prêt.',pay:'Encaissement enregistré.',cancel:'Ticket annulé.'}[action]);
 }catch(e){M(e.message);}finally{B(false);}}
 const setQty=(id,delta)=>I(prev=>({...prev,[id]:Math.max(0,Math.min(99,(prev[id]||0)+delta))}));
 const shares=()=>{const t=current?.cents||0,n=Math.max(2,parts),b=Math.floor(t/n);const a=Array(n).fill(b);a[n-1]=t-b*(n-1);return a;};
 const sPaid=(i)=>{const sh=shares();return (current?.payments||[]).reduce((x,y)=>x+y.amount,0)>=sh.slice(0,i+1).reduce((a,b)=>a+b,0);};
 const journal=rows=>rows.length?<div className="demo-scroll"><table><thead><tr><th>Date</th><th>Table</th><th>Paiement</th><th>Total</th></tr></thead><tbody>{rows.map(x=><tr key={x._id}><td>{new Date(x.createdAt).toLocaleString('fr-MA',{timeZone:'Africa/Casablanca'})}</td><td>{x.table===0?'Comptoir':x.table}</td><td>{names[x.payment]||'Non renseigné'}</td><td>{money(x.cents)}</td></tr>)}</tbody></table></div>:<p className="px-empty">Aucun encaissement enregistré.</p>;
 const nav=['Salle','Caisse','Produits','Tickets','Cuisine','Stock','Rapports','Demandes','Réglages'];
 const shortcuts=(d?.catalogue||[]).filter(p=>['Boissons'].includes(category(p))).slice(0,4);
 const tables=[1,2,3,4,5,6];
 const grid=tableEls=><div className="px-tables">{tables.map(n=>{const t=d.tickets.find(x=>x.table===n);return <button key={n} type="button" className="px-table" data-state={state(t)} aria-pressed={table===n} disabled={busy} onClick={()=>switchTicket(n)}><strong>T{n}</strong><span>{n>4?2:4} couverts</span><em>{t?names[t.status]:'Libre'}</em></button>;})}<button type="button" className="px-table" data-state={table===0&&!counterId?'ready':'free'} aria-pressed={table===0&&!counterId} disabled={busy} onClick={()=>switchTicket(0)}><strong>Nouveau ticket</strong><span>Comptoir</span></button></div>;
 const ticketPanel=<aside className="px-panel px-ticket">
  <div className="px-head"><h2>Ticket</h2><span>{label} · {current?names[current.status]:'Non enregistré'}</span></div>
  {locked&&current.status!=='standby'&&<p className="px-sub">Les articles déjà transmis restent inchangés. Ajoutez un complément, puis envoyez-le en cuisine.</p>}
  {current?.status==='standby'&&<p className="px-sub">Ticket en attente de règlement : les clients ont fini leur repas. Ajoutez des produits ou encaissez.</p>}
  <ul className="px-lines">
   {sentLines.map(l=><li key={`sent-${l._key}`}><div className="px-line-main"><span><i>{l.quantity} ×</i> {l.name}</span><b>{money(l.quantity*l.unitCents)}</b></div></li>)}
   {draftLines.map(l=><li key={`draft-${l._key}`}><div className="px-line-main"><span><i>{l.quantity} ×</i> {l.name}</span><b>{money(l.quantity*l.unitCents)}</b></div>{locked&&<small>Complément à envoyer</small>}<div className="px-qty"><button type="button" aria-label={`Retirer ${l.name}`} disabled={busy} onClick={()=>setQty(l._key,-1)}>−</button><button type="button" aria-label={`Ajouter ${l.name}`} disabled={busy} onClick={()=>setQty(l._key,1)}>+</button></div></li>)}
  </ul>
  {!total&&<p className="px-empty">Aucun article. Touchez un produit pour ouvrir le ticket.</p>}
  <div className="px-total"><span>Total</span><strong>{money2(total)}</strong></div>
  {paid>0&&<p className="px-sub">Déjà réglé {money2(paid)} · reste {money2(remaining)}</p>}
  {total>0&&<p className="px-sub">TVA {vat} % incluse {money2(Math.round(total-ht))} · HT {money2(Math.round(ht))}</p>}
  <label className="px-select">Mode de paiement<select value={payment} onChange={e=>P(e.target.value)}>{['especes','carte','autre'].filter(x=>cfg?.payments?.[x]!==false).map(x=><option key={x} value={x}>{names[x]}</option>)}</select></label>
  {payment==='especes'&&<label className="px-select">Espèces reçues (MAD)<input className="px-field" inputMode="decimal" value={cash} onChange={e=>K(e.target.value)} placeholder="0,00"/></label>}
  {(payment==='especes'&&give>0)&&<p className="px-sub">Rendu de monnaie : {money2(Math.max(0,change))}{change<0?' · manque '+money2(-change):''}</p>}
  <button type="button" className="px-primary" disabled={!remaining||busy||(payment==='especes'&&give>0&&give<remaining)} onClick={()=>perform('pay')}>{paid?'Encaisser le solde':'Encaisser le total'} {remaining?money2(remaining):''}</button>
  {locked&&draftLines.length>0&&<button type="button" className="px-ghost" disabled={busy} onClick={()=>perform('add')}>Envoyer le complément en cuisine</button>}
  {remaining>0&&locked&&!draftLines.length&&<div className="px-splitbox">
<div className="px-split-head"><h3>Partager l&rsquo;addition</h3><div className="px-seg"><button type="button" data-on={splitMode==='parts'} onClick={()=>SM('parts')}>Parts égales</button><button type="button" data-on={splitMode==='articles'} onClick={()=>SM('articles')}>Par article</button></div></div>
{splitMode==='parts'&&<div><label className="px-select">Nombre de convives<input className="px-field" inputMode="numeric" value={parts} onChange={e=>PT(Math.max(2,Math.min(20,Number(e.target.value)||2)))} aria-label="Nombre de parts"/></label>
<ul className="px-shares">{shares().map((sh,i)=><li key={i}><span>Part {i+1}{i+1===shares().length&&' (dernière)'}</span><b>{money2(sh)}</b><button type="button" className="px-ghost" disabled={busy||sPaid(i)} onClick={()=>perform('pay',table,{amount:sh})}>{sPaid(i)?'Réglée':'Encaisser'}</button></li>)}</ul>
<p className="px-sub">{parts} parts qui couvrent exactement le total — le centime d’ajustement est mis sur la dernière part. Mode de paiement choisi ci-dessus pour chaque part.</p></div>}
{splitMode==='articles'&&<ul className="px-shares">{sentLines.map(l=><li key={`it-${l._key}`}><span>{l.quantity} × {l.name}</span><b>{money2(l.quantity*l.unitCents)}</b><span className="px-peritem">{l.quantity>1&&<em>{l.quantity} convives possibles :</em>}{Array.from({length:l.quantity},(_,u)=><button key={u} type="button" className="px-chipbtn" disabled={busy} onClick={()=>perform('pay',table,{amount:l.unitCents})}>1 × {money2(l.unitCents)}</button>)}</span></li>)}</ul>}
<p className="px-sub">Partagé {money2(paid)} · reste {money2(remaining)} · le solde suit automatiquement.</p>
</div>}
  {!locked&&<div className="px-actions"><button type="button" className="px-ghost" disabled={!total||busy} onClick={()=>perform('save')}>Enregistrer</button><button type="button" className="px-ghost" disabled={!total||busy} onClick={()=>perform('send')}>Envoyer en cuisine</button>{total>0&&<button type="button" className="px-ghost" disabled={busy} onClick={()=>perform('standby')}>Mettre en attente</button>}{current&&<button type="button" className="px-ghost danger" disabled={busy} onClick={()=>{if(confirm('Annuler ce ticket ?'))perform('cancel');}}>Annuler</button>}</div>}
  {locked&&current.status!=='standby'&&<div className="px-actions"><button type="button" className="px-ghost" disabled={busy} onClick={()=>{if(draftLines.length){M('Envoyez le complément en cuisine ou encaissez le total avant de mettre ce ticket en attente.');return;}perform('standby');}}>Mettre en attente</button>{current.status==='pret'&&!paid&&<button type="button" className="px-ghost danger" disabled={busy} onClick={()=>{if(confirm('Annuler ce ticket ?'))perform('cancel');}}>Annuler</button>}</div>}
  {current?.status==='standby'&&<div className="px-actions"><button type="button" className="px-ghost" disabled={busy} onClick={()=>perform('restore')}>Reprendre le ticket</button>{!paid&&<button type="button" className="px-ghost danger" disabled={busy} onClick={()=>{if(confirm('Annuler ce ticket ?'))perform('cancel');}}>Annuler</button>}</div>}
  <p className="px-sub">{cfg?.receiptHeader||'Enregistre le règlement déjà reçu, sans débiter de carte.'}</p>
 </aside>;
 return <div className="posx">
  <div className="px-bar">
   <div className="px-brand"><img className="px-logo" src="/images/euro-dore.jpg" alt="" /><div><strong>FIPOSWEB</strong><small>CAISSE</small></div></div>
   <div className="px-meta"><span className="px-pill">Service du jour</span><span className="px-pill">{label}</span></div>
   <button type="button" className="px-ghost" disabled={busy} onClick={async()=>{await fetch('/api/auth/logout',{method:'POST'});location.href='/caisse/login';}}>Se déconnecter</button>
  </div>
  <nav className="px-nav" aria-label="Navigation caisse">{nav.map(x=><button type="button" key={x} className="px-chip" disabled={busy||!d} aria-pressed={tab===x} onClick={()=>{T(x);M('');}}>{x}</button>)}<button type="button" className="px-chip" disabled={busy} onClick={async()=>{try{const fresh=await load();if(tab==='Caisse'&&table!==null)choose(table,fresh,counterId);M('Caisse actualisée.');}catch(e){M(e.message);}}}>Actualiser</button></nav>
  {msg&&<p role="status" className="px-msg">{msg}</p>}
  {!d&&!msg&&<p className="px-load">Chargement de la caisse…</p>}
  {d&&<>
   {(tab==='Salle'||tab==='Rapports')&&<div className="px-kpis">{[['Recette du jour',money(sum)],['Encaissements',today.length],['Panier moyen',money(today.length?Math.round(sum/today.length):0)],['Tickets en cours',d.tickets.length]].map(([k,v])=><div key={k}><span>{k}</span><strong>{v}</strong></div>)}</div>}
   {alerts.length>0&&tab!=='Stock'&&<p className="px-msg" role="alert">Stock bas : {alerts.map(a=>a.productId).join(', ')}. Voir l’onglet Stock.</p>}
   {tab==='Salle'&&<section className="px-panel"><div className="px-head"><h2>Salle &amp; comptoir</h2><span>6 tables</span></div>{grid()}<div className="px-actions">{d.tickets.filter(t=>t.table===0).map(t=><button type="button" key={t._id} className="px-ghost" disabled={busy} aria-pressed={counterId===t._id} onClick={()=>switchTicket(0,t._id)}>Comptoir #{ticketRef(t)} · {names[t.status]} · {money2(t.cents-(t.payments||[]).reduce((s,p)=>s+p.amount,0))}</button>)}</div></section>}
   {tab==='Produits'&&<ProductManager catalogue={d.catalogue} onChanged={async()=>{await load();M('Catalogue mis à jour.');}}/>}
   {tab==='Caisse'&&<div className="px-pos">
    <section className="px-panel px-salle"><div className="px-head"><h2>Salle</h2><span>6 tables</span></div>{grid()}<div className="px-actions">{d.tickets.filter(t=>t.table===0).map(t=><button type="button" key={t._id} className="px-ghost" disabled={busy} aria-pressed={counterId===t._id} onClick={()=>switchTicket(0,t._id)}>Comptoir #{ticketRef(t)} · {names[t.status]} · {money2(t.cents-(t.payments||[]).reduce((s,p)=>s+p.amount,0))}</button>)}</div></section>
    <section className="px-panel px-menu">
     <div className="px-head"><h2>Menu</h2><span>{label}</span></div>
     {table===0&&shortcuts.length>0&&<div className="px-shortcuts">{shortcuts.map(p=><button type="button" key={p.id} className="px-short" disabled={busy} onClick={()=>setQty(p.id,1)}><strong>{p.name}</strong><span>{money(p.cents)}</span></button>)}</div>}
     <div className="px-chips">{['Tous','Boissons','Plats','Desserts'].map(c=><button key={c} type="button" className="px-chip" aria-pressed={cat===c} onClick={()=>C(c)}>{c}</button>)}</div>
     <label className="px-search">Rechercher<input value={search} onChange={e=>S(e.target.value)} placeholder="Nom du produit"/></label>
     <div className="px-grid">{d.catalogue.filter(p=>(cat==='Tous'||category(p)===cat)&&p.name.toLowerCase().includes(search.trim().toLowerCase())).map(p=>{const st=d.stock?.find(s=>s.productId===p.id);const low=st&&st.quantity<=(st.threshold??5);return <button type="button" key={p.id} className="px-card" disabled={busy} data-low={low?'1':undefined} style={{background:PAL[d.catalogue.indexOf(p)%PAL.length]}} onClick={()=>setQty(p.id,1)}><strong>{p.name}</strong><span>{money(p.cents)}</span>{low&&<em className="px-low">stock {st.quantity}</em>}</button>;})}</div>
    </section>
    {ticketPanel}
   </div>}
   {tab==='Cuisine'&&<section className="px-panel"><div className="px-head"><h2>Cuisine</h2><span>{d.tickets.filter(t=>inKitchen(t)).length} commande(s)</span></div><div className="px-orders">{d.tickets.filter(t=>inKitchen(t)).map(t=><article className="px-order" data-state={t.status==='pret'?'pret':'busy'} key={t._id}><div><strong>{t.table===0?`Comptoir #${ticketRef(t)}`:'Table '+t.table}</strong><span>{new Date(t.createdAt).toLocaleTimeString('fr-MA',{timeZone:'Africa/Casablanca',hour:'2-digit',minute:'2-digit'})} · {t.lines.length} article(s)</span><em>{names[t.status]}</em></div><ul>{t.pendingLines&&<li><strong>Complément uniquement</strong></li>}{(t.pendingLines||t.lines).map(l=><li key={l._key}>{l.quantity} × {l.name}</li>)}</ul>{(t.status==='cuisine'||t.status==='standby'&&t.parkedFrom==='cuisine')&&<button type="button" className="px-ghost" disabled={busy} onClick={()=>perform('ready',t.table,{ticketId:t._id})}>Marquer prêt</button>}</article>)}</div>{!d.tickets.some(t=>inKitchen(t))&&<p className="px-empty">Aucun ticket transmis.</p>}</section>}
   {tab==='Stock'&&<Stock/>}
   {tab==='Tickets'&&<section className="px-panel"><div className="px-head"><h2>Historique des encaissements</h2></div>{journal(d.sales)}<p className="px-sub">Fuseau Maroc · historique limité aux 200 dernières ventes.</p></section>}
   {tab==='Rapports'&&<Reports/>}
   {tab==='Demandes'&&<Messages/>}
   {tab==='Réglages'&&<><SettingsPanel cfg={cfg} onSaved={CFG}/><Team/></>}
  </>}
 </div>;
}
