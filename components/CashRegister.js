'use client';
import {useEffect,useState} from 'react';
import SettingsPanel from './SettingsPanel';
import ProductManager from './ProductManager';
import Team from './Team';
const money=n=>new Intl.NumberFormat('fr-MA',{style:'currency',currency:'MAD'}).format(n/100);
const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Casablanca',year:'numeric',month:'2-digit',day:'2-digit'});
const names={ouvert:'Ouvert',cuisine:'En cuisine',pret:'Prêt',especes:'Espèces',carte:'Carte',autre:'Autre'};
const category=p=>p.category||(['cafe','the','jus'].includes(p.id)?'Boissons':p.id==='dessert'?'Desserts':'Plats');
const sick={Boissons:0,Plats:1,Desserts:2};
export default function CashRegister(){
 const [d,D]=useState(null),[tab,T]=useState('Salle'),[table,A]=useState(1),[items,I]=useState({}),[cat,C]=useState('Tous'),[search,S]=useState(''),[payment,P]=useState('especes'),[busy,B]=useState(false),[msg,M]=useState(''),[cfg,CFG]=useState(null);
 async function load(){const r=await fetch('/api/pos',{cache:'no-store'});if(r.status===401){window.location.replace('/caisse/login?next=%2Fcaisse');throw Error('Connexion requise.');}const j=await r.json();if(!r.ok)throw Error(j.error);D(j);return j;}
 useEffect(()=>{load().then(data=>{const t=data.tickets.find(t=>t.table===1 && t.status==='ouvert');if(t) I(Object.fromEntries(t.lines.map(l=>[l._key,l.quantity])));}).catch(e=>M(e.message));},[]);
 useEffect(()=>{fetch('/api/settings',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(j?.settings)CFG(j.settings);}).catch(()=>{});},[]);
 const money2=n=>new Intl.NumberFormat('fr-MA',{style:'currency',currency:cfg?.currency||'MAD'}).format(n/100);
 const current=d?.tickets.find(t=>t.table===table);
 const today=d?.sales.filter(s=>date.format(new Date(s.createdAt))===d.day)||[];
 const sum=today.reduce((s,t)=>s+t.cents,0);
 const locked=current&&current.status!=='ouvert';
 const draftLines=(d?.catalogue||[]).filter(p=>items[p.id]>0).map(p=>({_key:p.id,name:p.name,unitCents:(locked?current.lines.find(l=>l._key===p.id)?.unitCents:undefined)??p.cents,quantity:items[p.id]}));
 const currentLines=locked?[...current.lines,...draftLines]:draftLines;
 const total=currentLines.reduce((s,p)=>s+p.unitCents*p.quantity,0);
 const vat=cfg?.vatRate??20;
 const ht=total/(1+vat/100);
 function choose(n,data=d){A(n);I(Object.fromEntries((data?.tickets.find(t=>t.table===n&&t.status==='ouvert')?.lines||[]).map(l=>[l._key,l.quantity])));T('Caisse');M('');}
 async function request(action,n,rev,extra){const r=await fetch('/api/pos',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,table:n,rev,...extra})});const j=await r.json();if(!r.ok)throw Error(j.error);}
 async function perform(action,n=table){B(true);M('');try{
 let t=d.tickets.find(x=>x.table===n);
 if(action==='save'||(tab==='Caisse'&&['pay','send'].includes(action)&&!locked)){
  await request('save',n,t?._rev||null,{items:Object.fromEntries(Object.entries(items).filter(([,q])=>q>0))});
  const fresh=await load();t=fresh.tickets.find(x=>x.table===n);
 }
 if(action!=='save')await request(action,n,t?._rev||null,action==='pay'?{payment}:action==='add'?{items:Object.fromEntries(Object.entries(items).filter(([,q])=>q>0))}:{});
 const fresh=await load();if(tab==='Caisse'){choose(n,fresh);}M({add:'Complément transmis à la cuisine.',save:'Ticket enregistré.',send:'Ticket transmis à la cuisine.',ready:'Ticket marqué prêt.',pay:'Encaissement enregistré.',cancel:'Ticket annulé.'}[action]);
 }catch(e){M(e.message);}finally{B(false);}}
 const setQty=(id,delta)=>I(prev=>({...prev,[id]:Math.max(0,Math.min(99,(prev[id]||0)+delta))}));
 const journal=(rows)=>rows.length?<div className="demo-scroll"><table><thead><tr><th>Date</th><th>Table</th><th>Paiement</th><th>Total</th></tr></thead><tbody>{rows.map(x=><tr key={x._id}><td>{new Date(x.createdAt).toLocaleString('fr-MA',{timeZone:'Africa/Casablanca'})}</td><td>{x.table}</td><td>{names[x.payment]||'Non renseigné'}</td><td>{money(x.cents)}</td></tr>)}</tbody></table></div>:<p className="muted">Aucun encaissement enregistré.</p>;
 const nav=['Salle','Caisse','Produits','Tickets','Cuisine','Rapports','Réglages'];
 const PAL=['linear-gradient(145deg,#22b2ff,#0b62c4)','linear-gradient(145deg,#22d98a,#0a7a55)','linear-gradient(145deg,#ffa32b,#d06208)','linear-gradient(145deg,#9b6bff,#5a2bd9)','linear-gradient(145deg,#ff4d75,#a3123a)','linear-gradient(145deg,#3fa0ff,#1d5fd0)'];
 return <div className="posx">
  <div className="px-bar">
   <div className="px-brand"><span className="px-logo">€</span><div><strong>FIPOSWEB</strong><small>CAISSE</small></div></div>
   <div className="px-meta"><span className="px-pill">Service du jour</span><span className="px-pill">Table <b>{table}</b></span></div>
   <button type="button" className="px-ghost" disabled={busy} onClick={async()=>{await fetch('/api/auth/logout',{method:'POST'});location.href='/caisse/login';}}>Se déconnecter</button>
  </div>
  <nav className="px-nav" aria-label="Navigation caisse">{nav.map(x=><button type="button" key={x} className="px-chip" disabled={busy||!d} aria-pressed={tab===x} onClick={()=>{T(x);M('');}}>{x}</button>)}<button type="button" className="px-chip" disabled={busy} onClick={async()=>{try{const fresh=await load();if(tab==='Caisse')choose(table,fresh);M('Caisse actualisée.');}catch(e){M(e.message);}}}>Actualiser</button></nav>
  {msg&&<p role="status" className="px-msg">{msg}</p>}
  {!d&&!msg&&<p className="px-load">Chargement de la caisse…</p>}
  {d&&<>
   {(tab==='Salle'||tab==='Rapports')&&<div className="px-kpis">{[['Recette du jour',money(sum)],['Encaissements',today.length],['Panier moyen',money(today.length?Math.round(sum/today.length):0)],['Tickets ouverts',d.tickets.length]].map(([k,v])=><div key={k}><span>{k}</span><strong>{v}</strong></div>)}</div>}
   {tab==='Salle'&&<section className="px-panel"><div className="px-head"><h2>Salle</h2><span>6 tables</span></div><div className="px-tables">{[1,2,3,4,5,6].map(n=>{const t=d.tickets.find(x=>x.table===n);return <button key={n} type="button" className="px-table" data-state={t?(t.status==='pret'?'ready':'busy'):'free'} onClick={()=>choose(n)}><strong>T{n}</strong><span>{n>4?2:4} couverts</span><em>{t?names[t.status]:'Libre'}</em></button>;})}</div></section>}
   {tab==='Produits'&&<ProductManager catalogue={d.catalogue} onChanged={async()=>{await load();M('Catalogue mis à jour.');}} />}
   {tab==='Caisse'&&<div className="px-pos"><section className="px-panel px-salle"><div className="px-head"><h2>Salle</h2><span>6 tables</span></div><div className="px-tables">{[1,2,3,4,5,6].map(n=>{const t=d.tickets.find(x=>x.table===n);return <button key={n} type="button" className="px-table" data-state={t?(t.status==='pret'?'ready':'busy'):'free'} aria-pressed={table===n} onClick={()=>choose(n)}><strong>T{n}</strong><span>{n>4?2:4} couverts</span><em>{t?names[t.status]:'Libre'}</em></button>;})}</div></section>
    <section className="px-panel px-menu">
     <div className="px-head"><h2>Menu</h2><span>Table {table}</span></div>
     <div className="px-chips">{['Tous','Boissons','Plats','Desserts'].map(c=><button key={c} type="button" className="px-chip" aria-pressed={cat===c} onClick={()=>C(c)}>{c}</button>)}</div>
     <label className="px-search">Rechercher<input value={search} onChange={e=>S(e.target.value)} placeholder="Nom du produit" /></label>
     <div className="px-grid">{d.catalogue.filter(p=>(cat==='Tous'||category(p)===cat)&&p.name.toLowerCase().includes(search.trim().toLowerCase())).map(p=><button type="button" key={p.id} className="px-card" disabled={busy} style={{background:PAL[d.catalogue.indexOf(p)%PAL.length]}} onClick={()=>setQty(p.id,1)}><strong>{p.name}</strong><span>{money(p.cents)}</span></button>)}</div>
    </section>
    <aside className="px-panel px-ticket">
     <div className="px-head"><h2>Ticket</h2><span>Table {table} · {current?names[current.status]:'Non enregistré'}</span></div>
     {locked&&<p className="px-sub">Les articles déjà transmis restent inchangés. Ajoutez un complément depuis le menu, puis envoyez-le en cuisine.</p>}
     <ul className="px-lines">{currentLines.map((l,i)=>{const sent=locked&&i<current.lines.length;return <li key={`${sent?'sent':'draft'}-${l._key}`}><div className="px-line-main"><span><i>{l.quantity} ×</i> {l.name}</span><b>{money(l.quantity*l.unitCents)}</b></div>{locked&&!sent&&<small>Complément à envoyer</small>}{!sent&&<div className="px-qty"><button type="button" aria-label={`Retirer ${l.name}`} disabled={busy} onClick={()=>setQty(l._key,-1)}>−</button><button type="button" aria-label={`Ajouter ${l.name}`} disabled={busy} onClick={()=>setQty(l._key,1)}>+</button></div>}</li>;})}</ul>
     {!currentLines.length&&<p className="px-empty">Aucun article. Touchez un produit pour ouvrir le ticket.</p>}
     <div className="px-total"><span>Total</span><strong>{money2(total)}</strong></div>
     {total>0&&<p className="px-sub">TVA {vat} % incluse {money2(Math.round(total-ht))} · HT {money2(Math.round(ht))}</p>}
     <label className="px-select">Mode de paiement<select value={payment} onChange={e=>P(e.target.value)}>{['especes','carte','autre'].filter(x=>cfg?.payments?.[x]!==false).map(x=><option key={x} value={x}>{names[x]}</option>)}</select></label>
     <button type="button" className="px-primary" disabled={!total||busy||(locked&&draftLines.length>0)} onClick={()=>perform('pay')}>Encaisser</button>
     {locked&&draftLines.length>0&&<button type="button" className="px-ghost" disabled={busy} onClick={()=>perform('add')}>Envoyer le complément en cuisine</button>}
     {!locked&&<div className="px-actions"><button type="button" className="px-ghost" disabled={!total||busy} onClick={()=>perform('save')}>Enregistrer</button><button type="button" className="px-ghost" disabled={!total||busy} onClick={()=>perform('send')}>Envoyer en cuisine</button>{current&&<button type="button" className="px-ghost danger" disabled={busy} onClick={()=>{if(confirm('Annuler ce ticket ouvert ?'))perform('cancel');}}>Annuler le ticket</button>}</div>}
     <p className="px-sub">{cfg?.receiptHeader||'Enregistre le règlement déjà reçu, sans débiter de carte.'}</p>
    </aside>
   </div>}
   {tab==='Cuisine'&&<section className="px-panel"><div className="px-head"><h2>Cuisine</h2><span>{d.tickets.filter(t=>t.status!=='ouvert').length} commande(s)</span></div><div className="px-orders">{d.tickets.filter(t=>t.status!=='ouvert').map(t=><article className="px-order" data-state={t.status} key={t._id}><div><strong>Table {t.table}</strong><span>{new Date(t.createdAt).toLocaleTimeString('fr-MA',{timeZone:'Africa/Casablanca',hour:'2-digit',minute:'2-digit'})} · {t.lines.length} article(s)</span><em>{names[t.status]}</em></div><ul>{t.pendingLines&&<li><strong>Complément uniquement</strong></li>}{(t.pendingLines||t.lines).map(l=><li key={l._key}>{l.quantity} × {l.name}</li>)}</ul>{t.status==='cuisine'&&<button type="button" className="px-ghost" disabled={busy} onClick={()=>perform('ready',t.table)}>Marquer prêt</button>}</article>)}</div>{!d.tickets.some(t=>t.status!=='ouvert')&&<p className="px-empty">Aucun ticket transmis.</p>}</section>}
   {(tab==='Tickets'||tab==='Rapports')&&<section className="px-panel"><div className="px-head"><h2>{tab==='Rapports'?'Encaissements du jour':'Historique des encaissements'}</h2></div>{journal(tab==='Rapports'?today:d.sales)}<p className="px-sub">Fuseau Maroc · historique limité aux 200 dernières ventes.</p></section>}
   {tab==='Réglages'&&<><SettingsPanel cfg={cfg} onSaved={CFG} /><Team /></>}
  </>}
 </div>;
}
