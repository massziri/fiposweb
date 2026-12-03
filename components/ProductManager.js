'use client';
import {useState} from 'react';
const CATS=['Boissons','Plats','Desserts'];
const money=n=>new Intl.NumberFormat('fr-MA',{style:'currency',currency:'MAD'}).format(n/100);
export default function ProductManager({catalogue,onChanged}){
 const [busy,B]=useState(false),[msg,S]=useState('');
 async function send(data,form){B(true);S('');try{const r=await fetch('/api/products',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const j=await r.json().catch(()=>null);if(!r.ok||!j?.ok)throw Error(j?.error||'Opération non confirmée.');form?.reset();S({create:'Produit ajouté au catalogue.',update:'Produit mis à jour.',delete:'Produit retiré du catalogue.'}[data.action]);onChanged();}catch(e){S(e.message);}finally{B(false);}}
 return <section className="demo-panel" style={{maxWidth:'820px'}}>
  <h2>Catalogue des produits</h2>
  <p className="muted">Vos produits remplacent les articles de démonstration dès que vous en créez au moins un. Ils apparaissent aussitôt comme cartes cliquables dans la caisse.</p>
  <form className="form" onSubmit={e=>{e.preventDefault();const f=e.currentTarget;const v=new FormData(f);send({action:'create',id:crypto.randomUUID(),name:v.get('name'),cents:Math.round(Number(v.get('price'))*100),category:v.get('category')},f);}}>
   <div className="form-row">
    <label>Nom du produit<input name="name" required maxLength={80}/></label>
    <label>Prix (MAD)<input type="number" name="price" min="0.01" max="1000000" step="0.01" required/></label>
   </div>
   <label>Catégorie<select name="category">{CATS.map(c=><option key={c}>{c}</option>)}</select></label>
   <button className="btn" disabled={busy}>Ajouter au catalogue</button>
  </form>
  <ul className="ticket-lines" style={{marginTop:'1rem'}}>{catalogue.map(p=><li key={p.id} style={{gridTemplateColumns:'1fr auto auto',alignItems:'center'}}>
   <span><strong>{p.name}</strong> · {p.category} · {money(p.cents)}</span>
   {p._rev&&<label style={{fontWeight:400}}>Prix (MAD)<input style={{width:'90px'}} type="number" min="0.01" max="1000000" step="0.01" defaultValue={(p.cents/100).toFixed(2)} data-price={p.id}/></label>}
   {p._rev&&<div className="pos-qty">
    <button type="button" disabled={busy} onClick={e=>{const li=e.currentTarget.closest('li');send({action:'update',id:p.id.replace('fipos-product-',''),rev:p._rev,name:p.name,cents:Math.round(Number(li.querySelector('input').value)*100),category:p.category});}}>Mettre à jour</button>
    <button type="button" disabled={busy} onClick={()=>send({action:'delete',id:p.id.replace('fipos-product-',''),rev:p._rev})}>Retirer</button>
   </div>}
  </li>)}</ul>
  {!catalogue.some(p=>p._rev)&&<p className="muted">Aucun produit personnalisé : la caisse utilise les articles de démonstration.</p>}
  <p role="status">{msg}</p>
 </section>;
}
