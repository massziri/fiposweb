'use client';
import {useEffect,useState} from 'react';
const f=n=>new Intl.NumberFormat('fr-MA',{style:'currency',currency:'MAD'}).format(n/100);
const methods={especes:'Espèces',carte:'Carte',autre:'Autre'};
export default function Reports(){
 const [z,SZ]=useState(null),[stats,SS]=useState(null),[error,E]=useState(''),[counted,C]=useState(''),[busy,B]=useState(false),[msg,M]=useState('');
 useEffect(()=>{Promise.all([fetch('/api/report?type=z',{cache:'no-store'}),fetch('/api/report?type=stats',{cache:'no-store'})]).then(async([a,b])=>{const j=await a.json(),k=await b.json();if(!a.ok)throw Error(j.error);SZ(j);SS(k);}).catch(e=>E(e.message));},[]);
 async function close(){B(true);M('');try{const r=await fetch('/api/report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({cashCounted:Math.round(Number(counted)*100)})});const j=await r.json();if(!r.ok)throw Error(j.error);SZ({...z,closures:[{_id:'new',day:j.day,cashCounted:Math.round(Number(counted)*100),cashExpected:j.cashExpected,difference:j.difference},...(z.closures||[])]});M(`Clôture enregistrée. Écart : ${f(j.difference)}.`);}catch(e){M(e.message);}finally{B(false);}}
 if(error)return <p className="px-msg">{error}</p>;
 if(!z||!stats)return <p className="px-load">Chargement des rapports…</p>;
 const max=Math.max(1,...stats.hours.map(h=>h.cents));
 return <div className="px-report">
  <section className="px-panel">
   <div className="px-head"><h2>Rapport Z · {z.day}</h2><span>{z.tickets} ticket(s)</span></div>
   <ul className="px-lines">{Object.entries(z.byMethod).map(([k,v])=><li key={k}><div className="px-line-main"><span>{methods[k]}</span><b>{f(v)}</b></div></li>)}</ul>
   <div className="px-total"><span>Total du jour</span><strong>{f(z.total)}</strong></div>
   <div className="px-select" style={{marginTop:'.8rem'}}><label htmlFor="cash">Espèces comptées (MAD)</label><input id="cash" inputMode="decimal" value={counted} onChange={e=>C(e.target.value)} placeholder="0,00" className="px-field"/></div>
   <div className="px-actions" style={{marginTop:'.6rem'}}>
    <button type="button" className="px-primary" disabled={busy||!counted} onClick={close} style={{width:'auto',padding:'.7rem 1.1rem'}}>Clôturer la caisse</button>
    <a className="px-ghost" href="/api/report?type=csv">Journal CSV</a>
   </div>
   {msg&&<p role="status" className="px-msg">{msg}</p>}
   {z.closures?.length>0&&<ul className="px-lines" style={{marginTop:'.7rem'}}>{z.closures.map(c=><li key={c._id}><div className="px-line-main"><span>Clôture {c.day}</span><b>{f(c.difference)}</b></div><small>Compté {f(c.cashCounted)} · attendu {f(c.cashExpected)}</small></li>)}</ul>}
  </section>
  <section className="px-panel">
   <div className="px-head"><h2>Ce qui marche, et quand</h2><span>{stats.tickets} vente(s)</span></div>
   <div className="px-kpis" style={{gridTemplateColumns:'repeat(2,minmax(0,1fr))'}}>
    <div><span>Chiffre d’affaires</span><strong>{f(stats.total)}</strong></div>
    <div><span>Panier moyen</span><strong>{f(stats.average)}</strong></div>
   </div>
   <h3 className="px-h3">Produits qui partent</h3>
   <ul className="px-lines">{stats.top.length?stats.top.map(t=><li key={t.name}><div className="px-line-main"><span>{t.name}</span><b>{f(t.cents)}</b></div></li>):<li className="px-empty">Aucune vente enregistrée.</li>}</ul>
   <h3 className="px-h3">Heures creuses et heures fortes</h3>
   <div className="px-bars">{stats.hours.filter(h=>h.hour>=6&&h.hour<=23).map(h=><div key={h.hour}><i style={{height:`${Math.round((h.cents/max)*100)}%`}}/><span>{h.hour}h</span></div>)}</div>
   <h3 className="px-h3">Journées fortes</h3>
   <ul className="px-lines">{stats.weekdays.map(w=><li key={w.label}><div className="px-line-main"><span>{w.label}</span><b>{f(w.cents)}</b></div></li>)}</ul>
  </section>
 </div>;
}
