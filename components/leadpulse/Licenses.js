'use client';
import {useEffect,useState} from 'react';
const api='/api/leadpulse/superadmin';
export default function Licenses(){
 const [accounts,setAccounts]=useState([]),[dates,setDates]=useState({}),[msg,setMsg]=useState(''),[busy,setBusy]=useState(false);
 async function load(){const r=await fetch(api,{cache:'no-store'});const d=await r.json();if(!r.ok)throw Error(d.error);setAccounts(d.accounts);}
 useEffect(()=>{load().catch(e=>setMsg(e.message));},[]);
 async function update(id,action){
  setBusy(true);setMsg('');
  try{const expires=action==='term' && dates[id] ? `${dates[id]}T23:59:59+01:00`:null;
   const r=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,action,expires})});const d=await r.json();if(!r.ok)throw Error(d.error);await load();setMsg('Modification enregistrée.');
  }catch(e){setMsg(e.message);}finally{setBusy(false);}
 }
 const [pending,setPending]=useState(null);
 return <div className="lp-main"><div className="lp-top"><div><h1>Super-admin · Comptes et licences</h1><p>Dernière IP observée uniquement. Les navigateurs ne transmettent pas l’adresse MAC.</p></div><a href="/leadpulse" className="lp-btn">Retour à LeadPulse</a></div>
 {msg&&<p role="status">{msg}</p>}
 {pending&&<section className="lp-panel lp-panel-body"><b>Retirer l’accès à {pending.name} ?</b><p>Si ce compte est le titulaire de l’espace, son équipe perdra aussi l’accès. Les données de l’espace ne seront pas effacées.</p><button className="lp-btn" disabled={busy} onClick={async()=>{await update(pending._id,'remove');setPending(null);}}>Confirmer le retrait</button>{' '}<button className="lp-btn" onClick={()=>setPending(null)}>Annuler</button></section>}
 <section className="lp-panel lp-scroll"><table className="lp-table"><thead><tr><th>Compte</th><th>Dernière IP</th><th>Échéance</th><th>Actions</th></tr></thead><tbody>{accounts.map(a=><tr key={a._id}><td><b>{a.name}</b><br/>{a.email} · {a.role}{a.deletedAt?' · Accès retiré':a.disabled?' · Suspendu':''}</td><td>{a.lastIp||'Non disponible'}</td><td>{a.lifetime?'À vie':new Date(a.expiresAt).toLocaleDateString('fr-MA',{timeZone:'Africa/Casablanca'})}</td><td>{!a.lifetime&&!a.deletedAt&&<div className="lp-inline"><input aria-label={`Nouvelle échéance pour ${a.email}`} type="date" value={dates[a._id]||''} onChange={e=>setDates({...dates,[a._id]:e.target.value})}/><button className="lp-btn" disabled={busy||!dates[a._id]} onClick={()=>update(a._id,'term')}>Fixer l’échéance</button><button className="lp-btn" disabled={busy} onClick={()=>setPending(a)}>Retirer l’accès</button></div>}</td></tr>)}</tbody></table></section></div>;
}
