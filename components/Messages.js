'use client';
import {useEffect,useState} from 'react';
export default function Messages(){
 const [rows,S]=useState(null),[error,E]=useState('');
 useEffect(()=>{fetch('/api/messages',{cache:'no-store'}).then(async r=>{const j=await r.json();if(!r.ok)throw Error(j.error);S(j.items);}).catch(e=>E(e.message));},[]);
 async function toggle(row){const r=await fetch('/api/messages',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:row._id,read:!row.read})});if(r.ok)S(prev=>prev.map(x=>x._id===row._id?{...x,read:!x.read}:x));}
 if(error)return <p className="px-msg">{error}</p>;
 if(!rows)return <p className="px-load">Chargement des demandes…</p>;
 return <section className="px-panel">
  <div className="px-head"><h2>Demandes reçues</h2><span>{rows.filter(r=>!r.read).length} non lue(s)</span></div>
  {rows.length===0&&<p className="px-empty">Aucune demande pour le moment.</p>}
  <div className="px-orders">{rows.map(r=><article className="px-order" key={r._id} data-state={r.read?'pret':'busy'}>
   <div><strong>{r.name}</strong><span>{r.email}</span><em>{r.read?'Lu':'Nouveau'} · {new Date(r.createdAt).toLocaleString('fr-MA',{timeZone:'Africa/Casablanca'})}{r.emailed?' · e-mail envoyé':' · sans e-mail'}</em></div>
   <p className="px-sub" style={{flexBasis:'100%'}}>{r.message}</p>
   <button type="button" className="px-ghost" onClick={()=>toggle(r)}>{r.read?'Marquer non lu':'Marquer lu'}</button>
  </article>)}</div>
 </section>;
}
