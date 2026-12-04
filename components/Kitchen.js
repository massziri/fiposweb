'use client';
import {useEffect,useState} from 'react';
export default function Kitchen(){
 const [rows,S]=useState(null),[error,E]=useState(''),[busy,B]=useState(false);
 async function load(){const r=await fetch('/api/kitchen',{cache:'no-store'});if(r.status===401){location.replace('/caisse/login');return;}const j=await r.json();if(!r.ok)throw Error(j.error);S(j.tickets);E('');}
 useEffect(()=>{const refresh=()=>load().catch(e=>E(e.message));refresh();const id=setInterval(refresh,10000);return ()=>clearInterval(id);},[]);
 async function mark(t){B(true);try{const r=await fetch('/api/kitchen',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({table:t.table,rev:t._rev})});if(!r.ok)throw Error((await r.json()).error);await load();}catch(e){E(e.message);}finally{B(false);}}
 return <section className="demo-panel pos"><h2>Commandes cuisine</h2><div className="pos-nav"><button onClick={()=>load().catch(e=>E(e.message))}>Actualiser</button><button onClick={async()=>{try{const r=await fetch('/api/auth/logout',{method:'POST'});if(!r.ok)throw Error('Déconnexion non confirmée.');location.href='/caisse/login';}catch(e){E(e.message);}}}>Se déconnecter</button></div>{error&&<p role="alert">{error}</p>}{!error&&!rows&&<p>Chargement…</p>}{rows?.length===0&&<p>Aucune commande transmise.</p>}<div className="pos-tables">{rows?.map(t=><article className="pos-table" key={t.table}><strong>Table {t.table} · {t.status==='pret'?'Prêt':'En préparation'}</strong><ul>{t.pendingLines&&<li><strong>Complément uniquement</strong></li>}{(t.pendingLines||t.lines).map(l=><li key={l._key}>{l.quantity} × {l.name}</li>)}</ul>{t.status==='cuisine'&&<button className="btn" disabled={busy} onClick={()=>mark(t)}>Marquer prêt</button>}</article>)}</div></section>;
}
