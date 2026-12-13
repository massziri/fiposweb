'use client';
import {useEffect,useRef,useState} from 'react';
import {companyFields} from '../lib/accountingSettings.mjs';

export default function AccountingSettings({refreshRecords, year}) {
  const [company, setCompany] = useState(null), [sync, setSync] = useState(null);
  const [busy, setBusy] = useState(false), [message, setMessage] = useState('');
  const [events, setEvents] = useState([]);
  const mounted = useRef(false);
  async function request(options) {
    const res = await fetch('/api/accounting/settings', {cache:'no-store', ...options});
    const data = await res.json();
    if (!res.ok) throw Error(data.error || 'Requête interrompue.');
    return data;
  }
  useEffect(() => {
    mounted.current = true;
    const controller = new AbortController();
    setBusy(true);
    request({signal:controller.signal}).then(data => {
      if (!controller.signal.aborted) {setCompany(data.company);setSync(data.sync);}
    }).catch(e => {if (!controller.signal.aborted) setMessage(e.message);})
      .finally(() => {if (!controller.signal.aborted) setBusy(false);});
    return () => {mounted.current = false;controller.abort();};
  }, []);
  async function save(e) {
    e.preventDefault();setBusy(true);setMessage('');
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const data = await request({method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(fields)});
      setCompany(data.company);setMessage('Paramètres de la société enregistrés.');
    } catch(e) {setMessage(e.message);}
    finally {setBusy(false);}
  }
  async function refresh() {
    setBusy(true);setMessage('');
    try {
      const [data] = await Promise.all([request(), refreshRecords(year)]);
      if (!mounted.current) return;
      setCompany(v=>v ?? data.company);setSync(data.sync);
      setEvents(v=>[{at:data.sync.checkedAt,label:`Exercice ${year} : données en ligne actualisées.`},...v].slice(0,6));
      setMessage('Actualisation terminée.');
    } catch(e) {if(mounted.current)setMessage(e.message);}
    finally {if(mounted.current)setBusy(false);}
  }
  return <div className="demo-grid acc-no-print">
    <section className="demo-panel">
      <h2>Société</h2>
      {company ? <form className="form" onSubmit={save}>{companyFields.map(([name,label,max])=>
        <label key={name}>{label}<input name={name} type={name==='societe_email'?'email':name==='societe_tel'?'tel':'text'} value={company[name]} maxLength={max} disabled={busy} onChange={e=>setCompany({...company,[name]:e.target.value})}/></label>
      )}<button className="btn" disabled={busy}>Enregistrer la société</button></form> : <p>{busy?'Chargement…':'Paramètres de la société indisponibles.'}</p>}
      <p className="muted">Les paramètres de la société sont enregistrés dans le compte web. Ils ne remplacent pas les réglages locaux de Windows.</p>
    </section>
    <section className="demo-panel">
      <h2>Synchronisation Windows</h2>
      <p className="muted">Le site lit les pièces du compte connecté. Pour envoyer des pièces conservées hors ligne, lancez d’abord <strong>Paramètres → Synchroniser maintenant</strong> sur Windows, puis actualisez ici.</p>
      {sync&&<dl><dt>Compte de synchronisation</dt><dd>{sync.email}</dd><dt>Identifiant de synchronisation</dt><dd style={{overflowWrap:'anywhere'}}><code>{sync.owner}</code></dd><dt>Enregistrements comptables en ligne, tous exercices (clients inclus)</dt><dd>{sync.count}</dd><dt>Dernière lecture du serveur</dt><dd>{new Date(sync.checkedAt).toLocaleString('fr-FR')}</dd></dl>}
      <button className="btn" type="button" onClick={refresh} disabled={busy}>Actualiser les données en ligne</button>
      {message&&<p role="status">{message}</p>}
      {!!events.length&&<><h3>Actualisations de cette visite</h3><ul>{events.map((item,i)=><li key={`${item.at}-${i}`}>{new Date(item.at).toLocaleTimeString('fr-FR')} · {item.label}</li>)}</ul></>}
    </section>
  </div>;
}
