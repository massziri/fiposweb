'use client';
import {useEffect,useState} from 'react';
const f=n=>new Intl.NumberFormat('fr-MA',{style:'currency',currency:'MAD'}).format(n/100);
export default function Stock(){
 const [rows,S]=useState(null),[error,E]=useState(''),[busy,B]=useState(false);
 async function load(){const r=await fetch('/api/stock',{cache:'no-store'});const j=await r.json();if(!r.ok)throw Error(j.error);S(j.items.map(x=>({...x,edit:{quantity:String(x.quantity),threshold:String(x.threshold),cost:String((x.costCents/100).toFixed(2))}})));E('');}
 useEffect(()=>{load().catch(e=>E(e.message));},[]);
 function set(id,key,value){S(prev=>prev.map(x=>x.id===id?{...x,edit:{...x.edit,[key]:value}}:x));}
 async function save(row){B(true);try{const r=await fetch('/api/stock',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({productId:row.id,quantity:Number(row.edit.quantity),threshold:Number(row.edit.threshold),costCents:Math.round(Number(row.edit.cost)*100)})});const j=await r.json();if(!r.ok)throw Error(j.error);await load();}catch(e){E(e.message);}finally{B(false);}}
 if(error)return <section className="px-panel"><p className="px-msg">{error}</p></section>;
 if(!rows)return <p className="px-load">Chargement du stock…</p>;
 const alerts=rows.filter(x=>x.quantity<=x.threshold);
 return <section className="px-panel">
  <div className="px-head"><h2>Stock boissons &amp; denrées</h2><span>{alerts.length?`${alerts.length} alerte(s)`:'seuils respectés'}</span></div>
  {alerts.length>0&&<p className="px-msg" role="alert">À recommander : {alerts.map(a=>a.name).join(', ')}.</p>}
  <div className="demo-scroll">
   <table className="px-stock">
    <thead><tr><th>Produit</th><th>Quantité</th><th>Seuil</th><th>Coût matière</th><th>Marge</th><th></th></tr></thead>
    <tbody>{rows.map(r=><tr key={r.id} data-alert={r.quantity<=r.threshold}>
     <td>{r.name}</td>
     <td><input inputMode="numeric" value={r.edit.quantity} onChange={e=>set(r.id,'quantity',e.target.value)} aria-label={`Quantité ${r.name}`}/></td>
     <td><input inputMode="numeric" value={r.edit.threshold} onChange={e=>set(r.id,'threshold',e.target.value)} aria-label={`Seuil ${r.name}`}/></td>
     <td><input inputMode="decimal" value={r.edit.cost} onChange={e=>set(r.id,'cost',e.target.value)} aria-label={`Coût ${r.name}`}/></td>
     <td>{r.quantity<=r.threshold?'rupture proche':`${f(r.cents-r.costCents)}`}</td>
     <td><button type="button" className="px-ghost" disabled={busy} onClick={()=>save(r)}>Enregistrer</button></td>
    </tr>)}</tbody>
   </table>
  </div>
  <p className="px-sub">Le stock est décrémenté automatiquement à chaque encaissement.</p>
 </section>;
}
