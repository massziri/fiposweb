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
const category=p=>p.category||(['cafe','the','jus'].includes(p.id)?'Boissons':p.id==='dessert'?'Desserts':'Plats');
const PAL=['linear-gradient(145deg,#22b2ff,#0b62c4)','linear-gradient(145deg,#22d98a,#0a7a55)','linear-gradient(145deg,#ffa32b,#d06208)','linear-gradient(145deg,#9b6bff,#5a2bd9)','linear-gradient(145deg,#ff4d75,#a3123a)','linear-gradient(145deg,#3fa0ff,#1d5fd0)'];
export default function CashRegister(){
 const [d,D]=useState(null),[tab,T]=useState('Salle'),[table,A]=useState(1),[items,I]=useState({}),[cat,C]=useState('Tous'),[search,S]=useState(''),[payment,P]=useState('especes'),[busy,B]=useState(false),[msg,M]=useState(''),[cfg,CFG]=useState(null),[cash,K]=useState(''),[parts,PT]=useState(2);
 async function load(){const r=await fetch('/api/pos',{cache:'no-store'});if(r.status===401){window.location.replace('/caisse/login?next=%2Fcaisse');throw Error('Connexion requise.');}const j=await r.json();if(!r.ok)throw Error(j.error);D(j);return j;}
 useEffect(()=>{load().then(data=>{const t=data.tickets.find(t=>t.table===1&&['ouvert','standby'].includes(t.status));if(t)I(Object.fromEntries(t.lines.map(l=>[l._key,l.quantity])));}).catch(e=>M(e.message));},[]);
 useEffect(()=>{fetch('/api/settings',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(j?.settings)CFG(j.settings);}).catch(()=>{});},[]);
 const money2=n=>new Intl.NumberFormat('fr-MA',{style:'currency',currency:cfg?.currency||'MAD'}).format(n/100);
 const current=d?.tickets.find(t=>t.table===table);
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
 const label=table===0?'Comptoir':`Table ${table}`;
 const state=t=>t?(t.status==='pret'?'ready':t.status==='standby'?'standby':'busy'):'free';
 function choose(n,data=d){if(n===null)return;A(n);const t=data?.tickets.find(x=>x.table===n&&['ouvert','standby'].includes(x.status));I(Object.fromEntries((t?.lines||[]).map(l=>[l._key,l.quantity])));T('Caisse');M('');K('');}
 async function request(action,n,rev,extra={}){const r=await fetch('/api/pos',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,table:n,rev,...extra})});const j=await r.json();if(!r.ok)throw Error(j.error);}
 async function perform(action,n=table,extra={}){B(true);M('');try{
  let t=d.tickets.find(x=>x.table===n);
  const payload=Object.fromEntries(Object.entries(items).filter(([,q])=>q>0));
  if(action==='save'||action==='send'){
   if(!Object.keys(payload).length&&!t){M('Ajoutez au moins un article.');B(false);return;}
   if(Object.keys(payload).length)await request('save',n,t?._rev||null,{items:payload});
   const fresh0=await load();t=fresh0.tickets.find(x=>x.table===n);
   if(action==='send'&&t)await request('send',n,t._rev);
  }else if(action==='add'){await request('add',n,t?._rev||null,{items:payload});}
  else{await request(action,n,t?._rev||null,action==='pay'?{payment,...extra}:{});}
  const fresh=await load();
  if(action==='save'||action==='send'){if(tab==='Caisse')choose(n,fresh);else{I({});}}
  else{I({});K('');
   if(action==='standby'){A(0);T('Salle');}
   else if(action==='restore'){const tk=fresh.tickets.find(x=>x.table===n);I(Object.fromEntries((tk?.lines||[]).map(l=>[l._key,l.quantity])));A(n);T('Caisse');}
  }
  M({add:'Complément transmis à la cuisine.',standby:'Ticket mis en attente. La table est libre, cliquez dessus pour le reprendre.',restore:'Ticket repris : articles restaurés dans le panier.',save:'Ticket enregistré.',send:'Ticket transmis à la cuisine.',ready:'Ticket marqué prêt.',pay:'Encaissement enregistré.',cancel:'Ticket annulé.'}[action]);
 }catch(e){M(e.message);}finally{B(false);}}
 const setQty=(id,delta)=>I(prev=>({...prev,[id]:Math.max(0,Math.min(99,(prev[id]||0)+delta))}));
 const journal=rows=>rows.length?<div className="demo-scroll"><table><thead><tr><th>Date</th><th>Table</th><th>Paiement</th><th>Total</th></tr></thead><tbody>{rows.map(x=><tr key={x._id}><td>{new Date(x.createdAt).toLocaleString('fr-MA',{timeZone:'Africa/Casablanca'})}</td><td>{x.table===0?'Comptoir':x.table}</td><td>{names[x.payment]||'Non renseigné'}</td><td>{money(x.cents)}</td></tr>)}</tbody></table></div>:<p className="px-empty">Aucun encaissement enregistré.</p>;
 const nav=['Salle','Caisse','Produits','Tickets','Cuisine','Stock','Rapports','Demandes','Réglages'];
 const shortcuts=(d?.catalogue||[]).filter(p=>['Boissons'].includes(category(p))).slice(0,4);
 const tables=[1,2,3,4,5,6];
 const grid=tableEls=><div className="px-tables">{tables.map(n=>{const t=d.tickets.find(x=>x.table===n);return <button key={n} type="button" className="px-table" data-state={state(t)} aria-pressed={table===n} onClick={()=>choose(n)}><strong>T{n}</strong><span>{n>4?2:4} couverts</span><em>{t?names[t.status]:'Libre'}</em></button>;})}<button type="button" className="px-table" data-state={table===0?'ready':(d.tickets.find(t=>t.table===0)?'busy':'free')} aria-pressed={table===0} onClick={()=>choose(0)}><strong>Comptoir</strong><span>vente rapide</span><em>{d.tickets.find(t=>t.table===0)?names[d.tickets.find(t=>t.table===0).status]:'Libre'}</em></button></div>;
 const ticketPanel=<aside className="px-panel px-ticket">
  <div className="px-head"><h2>Ticket</h2><span>{label} · {current?names[current.status]:'Non enregistré'}</span></div>
  {locked&&current.status!=='standby'&&<p className="px-sub">Les articles déjà transmis restent inchangés. Ajoutez un complément, puis envoyez-le en cuisine.</p>}
  {current?.status==='standby'&&<p className="px-sub">Ticket en attente de règlement : les clients ont fini leur repas. Ajoutez des produits ou encaissez.</p>}
  <ul className="px-lines">
   {sentLines.map(l=><li key={`sent-${l._key}`}><div className="px-line-main"><span><i>{l.quantity} ×</i> {l.name}</span><b>{money(l.quantity*l.unitCents)}</b></div><button type="button" className="px-ghost" disabled={busy} onClick={()=>perform('pay',table,{amount:l.unitCents*l.quantity})}>Régler cet article</button></li>)}
   {draftLines.map(l=><li key={`draft-${l._key}`}><div className="px-line-main"><span><i>{l.quantity} ×</i> {l.name}</span><b>{money(l.quantity*l.unitCents)}</b></div>{locked&&<small>Complément à envoyer</small>}<div className="px-qty"><button type="button" aria-label={`Retirer ${l.name}`} disabled={busy} onClick={()=>setQty(l._key,-1)}>−</button><button type="button" aria-label={`Ajouter ${l.name}`} disabled={busy} onClick={()=>setQty(l._key,1)}>+</button></div></li>)}
  </ul>
  {!total&&<p className="px-empty">Aucun article. Touchez un produit pour ouvrir le ticket.</p>}
  <div className="px-total"><span>Total</span><strong>{money2(total)}</strong></div>
  {paid>0&&<p className="px-sub">Déjà réglé {money2(paid)} · reste {money2(remaining)}</p>}
  {total>0&&<p className="px-sub">TVA {vat} % incluse {money2(Math.round(total-ht))} · HT {money2(Math.round(ht))}</p>}
  <label className="px-select">Mode de paiement<select value={payment} onChange={e=>P(e.target.value)}>{['especes','carte','autre'].filter(x=>cfg?.payments?.[x]!==false).map(x=><option key={x} value={x}>{names[x]}</option>)}</select></label>
  {payment==='especes'&&<label className="px-select">Espèces reçues (MAD)<input className="px-field" inputMode="decimal" value={cash} onChange={e=>K(e.target.value)} placeholder="0,00"/></label>}
  {(payment==='especes'&&give>0)&&<p className="px-sub">Rendu de monnaie : {money2(Math.max(0,change))}{change<0?' · manque '+money2(-change):''}</p>}
  <button type="button" className="px-primary" disabled={!remaining||busy||draftLines.length>0} onClick={()=>perform('pay')}>Encaisser {remaining?money2(remaining):''}</button>
  {locked&&draftLines.length>0&&<button type="button" className="px-ghost" disabled={busy} onClick={()=>perform('add')}>Envoyer le complément en cuisine</button>}
  {remaining>0&&locked&&<div className="px-split"><label className="px-select">Partager l’addition<input className="px-field" inputMode="numeric" value={parts} onChange={e=>PT(Math.max(2,Math.min(20,Number(e.target.value)||2)))} aria-label="Nombre de parts"/></label><button type="button" className="px-ghost" disabled={busy} onClick={()=>perform('pay',table,{amount:Math.ceil(remaining/Math.max(2,parts))})}>Encaisser 1 part ({money2(Math.ceil(remaining/Math.max(2,parts)))})</button></div>}
  {!locked&&<div className="px-actions"><button type="button" className="px-ghost" disabled={!total||busy} onClick={()=>perform('save')}>Enregistrer</button><button type="button" className="px-ghost" disabled={!total||busy} onClick={()=>perform('send')}>Envoyer en cuisine</button>{current&&<button type="button" className="px-ghost" disabled={busy} onClick={()=>perform('standby')}>Mettre en attente</button>}{current&&<button type="button" className="px-ghost danger" disabled={busy} onClick={()=>{if(confirm('Annuler ce ticket ?'))perform('cancel');}}>Annuler</button>}</div>}
  {locked&&current.status!=='standby'&&<div className="px-actions"><button type="button" className="px-ghost" disabled={busy} onClick={()=>perform('standby')}>Mettre en attente</button>{current.status==='pret'&&<button type="button" className="px-ghost danger" disabled={busy} onClick={()=>{if(confirm('Annuler ce ticket ?'))perform('cancel');}}>Annuler</button>}</div>}
  {current?.status==='standby'&&<div className="px-actions"><button type="button" className="px-ghost" disabled={busy} onClick={()=>perform('restore')}>Reprendre la table</button><button type="button" className="px-ghost danger" disabled={busy} onClick={()=>{if(confirm('Annuler ce ticket ?'))perform('cancel');}}>Annuler</button></div>}
  <p className="px-sub">{cfg?.receiptHeader||'Enregistre le règlement déjà reçu, sans débiter de carte.'}</p>
 </aside>;
 return <div className="posx">
  <div className="px-bar">
   <div className="px-brand"><span className="px-logo">€</span><div><strong>FIPOSWEB</strong><small>CAISSE</small></div></div>
   <div className="px-meta"><span className="px-pill">Service du jour</span><span className="px-pill">{label}</span></div>
   <button type="button" className="px-ghost" disabled={busy} onClick={async()=>{await fetch('/api/auth/logout',{method:'POST'});location.href='/caisse/login';}}>Se déconnecter</button>
  </div>
  <nav className="px-nav" aria-label="Navigation caisse">{nav.map(x=><button type="button" key={x} className="px-chip" disabled={busy||!d} aria-pressed={tab===x} onClick={()=>{T(x);M('');}}>{x}</button>)}<button type="button" className="px-chip" disabled={busy} onClick={async()=>{try{const fresh=await load();if(tab==='Caisse'&&table!==null)choose(table,fresh);M('Caisse actualisée.');}catch(e){M(e.message);}}}>Actualiser</button></nav>
  {msg&&<p role="status" className="px-msg">{msg}</p>}
  {!d&&!msg&&<p className="px-load">Chargement de la caisse…</p>}
  {d&&<>
   {(tab==='Salle'||tab==='Rapports')&&<div className="px-kpis">{[['Recette du jour',money(sum)],['Encaissements',today.length],['Panier moyen',money(today.length?Math.round(sum/today.length):0)],['Tickets en cours',d.tickets.length]].map(([k,v])=><div key={k}><span>{k}</span><strong>{v}</strong></div>)}</div>}
   {alerts.length>0&&tab!=='Stock'&&<p className="px-msg" role="alert">Stock bas : {alerts.map(a=>a.productId).join(', ')}. Voir l’onglet Stock.</p>}
   {tab==='Salle'&&<section className="px-panel"><div className="px-head"><h2>Salle &amp; comptoir</h2><span>6 tables</span></div>{grid()}</section>}
   {tab==='Produits'&&<ProductManager catalogue={d.catalogue} onChanged={async()=>{await load();M('Catalogue mis à jour.');}}/>}
   {tab==='Caisse'&&<div className="px-pos">
    <section className="px-panel px-salle"><div className="px-head"><h2>Salle</h2><span>6 tables</span></div>{grid()}</section>
    <section className="px-panel px-menu">
     <div className="px-head"><h2>Menu</h2><span>{label}</span></div>
     {table===0&&shortcuts.length>0&&<div className="px-shortcuts">{shortcuts.map(p=><button type="button" key={p.id} className="px-short" disabled={busy} onClick={()=>setQty(p.id,1)}><strong>{p.name}</strong><span>{money(p.cents)}</span></button>)}</div>}
     <div className="px-chips">{['Tous','Boissons','Plats','Desserts'].map(c=><button key={c} type="button" className="px-chip" aria-pressed={cat===c} onClick={()=>C(c)}>{c}</button>)}</div>
     <label className="px-search">Rechercher<input value={search} onChange={e=>S(e.target.value)} placeholder="Nom du produit"/></label>
     <div className="px-grid">{d.catalogue.filter(p=>(cat==='Tous'||category(p)===cat)&&p.name.toLowerCase().includes(search.trim().toLowerCase())).map(p=>{const st=d.stock?.find(s=>s.productId===p.id);const low=st&&st.quantity<=(st.threshold??5);return <button type="button" key={p.id} className="px-card" disabled={busy} data-low={low?'1':undefined} style={{background:PAL[d.catalogue.indexOf(p)%PAL.length]}} onClick={()=>setQty(p.id,1)}><strong>{p.name}</strong><span>{money(p.cents)}</span>{low&&<em className="px-low">stock {st.quantity}</em>}</button>;})}</div>
    </section>
    {ticketPanel}
   </div>}
   {tab==='Cuisine'&&<section className="px-panel"><div className="px-head"><h2>Cuisine</h2><span>{d.tickets.filter(t=>['cuisine','pret'].includes(t.status)).length} commande(s)</span></div><div className="px-orders">{d.tickets.filter(t=>['cuisine','pret'].includes(t.status)).map(t=><article className="px-order" data-state={t.status==='pret'?'pret':'busy'} key={t._id}><div><strong>{t.table===0?'Comptoir':'Table '+t.table}</strong><span>{new Date(t.createdAt).toLocaleTimeString('fr-MA',{timeZone:'Africa/Casablanca',hour:'2-digit',minute:'2-digit'})} · {t.lines.length} article(s)</span><em>{names[t.status]}</em></div><ul>{t.pendingLines&&<li><strong>Complément uniquement</strong></li>}{(t.pendingLines||t.lines).map(l=><li key={l._key}>{l.quantity} × {l.name}</li>)}</ul>{t.status==='cuisine'&&<button type="button" className="px-ghost" disabled={busy} onClick={()=>perform('ready',t.table)}>Marquer prêt</button>}</article>)}</div>{!d.tickets.some(t=>['cuisine','pret'].includes(t.status))&&<p className="px-empty">Aucun ticket transmis.</p>}</section>}
   {tab==='Stock'&&<Stock/>}
   {tab==='Tickets'&&<section className="px-panel"><div className="px-head"><h2>Historique des encaissements</h2></div>{journal(d.sales)}<p className="px-sub">Fuseau Maroc · historique limité aux 200 dernières ventes.</p></section>}
   {tab==='Rapports'&&<Reports/>}
   {tab==='Demandes'&&<Messages/>}
   {tab==='Réglages'&&<><SettingsPanel cfg={cfg} onSaved={CFG}/><Team/></>}
  </>}
 </div>;
}
