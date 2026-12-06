'use client';
import {useEffect,useState} from 'react';
import PasswordInput from './PasswordInput';
export default function Team(){
 const [members,M]=useState([]),[status,S]=useState(''),[busy,B]=useState(false);
 async function load(){const r=await fetch('/api/team',{cache:'no-store'});const j=await r.json();if(!r.ok)throw Error(j.error);M(j.members);}
 useEffect(()=>{load().catch(e=>S(e.message));},[]);
 async function send(data,form){B(true);S('');try{const r=await fetch('/api/team',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const j=await r.json();if(!r.ok)throw Error(j.error);form?.reset();S('Modification enregistrée.');await load();}catch(e){S(e.message);}finally{B(false);}}
 return <section className="demo-panel pos"><h2>Équipe · Comptes Cuisine</h2><p className="muted">Ces comptes ne voient que les commandes transmises en cuisine. Communiquez le mot de passe à votre équipe par un canal privé.</p><form className="form" onSubmit={e=>{e.preventDefault();const f=e.currentTarget;send({action:'create',...Object.fromEntries(new FormData(f))},f);}}><label>Adresse e-mail<input type="email" name="email" maxLength={200} required /></label><label>Mot de passe (12 caractères minimum)<PasswordInput name="password" minLength={12} maxLength={72} autoComplete="new-password" required /></label><button className="btn" disabled={busy}>Créer un compte Cuisine</button></form><ul className="ticket-lines">{members.map(x=><li key={x._id}><span>{x.email}</span><span>{x.disabled?'Désactivé':'Actif'}</span><button type="button" disabled={busy} onClick={()=>send({action:x.disabled?'enable':'disable',id:x._id})}>{x.disabled?'Réactiver':'Désactiver'}</button></li>)}</ul><p role="status">{status}</p></section>;
}
