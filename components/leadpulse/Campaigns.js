'use client';

import { useMemo, useRef, useState } from 'react';



const TEMPLATE = `Entreprise;ICE;Contact;Poste;Telephone;Email;Ville;Secteur
Restaurant Dar Salam;002456789000021;Karim Salam;Gérant;+212 6 61 22 33 44;contact@darsalam.ma;Casablanca;Restaurant
Café Atlas;001987654000017;Nadia Bennis;Directrice;+212 5 37 12 34 56;n.bennis@cafeatlas.ma;Rabat;Café`;

/* CSV tolérant : séparateur ; ou , ; en-têtes accentués acceptés. */
function parseCsv(text) {
  const clean = text.replace(/^\uFEFF/, '').trim();
  if (!clean) return { rows: [], error: 'Le fichier est vide.' };
  const firstLine = clean.split(/\r?\n/)[0];
  const sep = (firstLine.match(/;/g) || []).length >= (firstLine.match(/,/g) || []).length ? ';' : ',';
  const split = (line) => {
    const out = [];
    let cur = '';
    let quoted = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (quoted && line[i + 1] === '"') { cur += '"'; i += 1; } else quoted = !quoted;
      } else if (ch === sep && !quoted) { out.push(cur); cur = ''; } else cur += ch;
    }
    out.push(cur);
    return out.map((v) => v.trim());
  };
  const lines = clean.split(/\r?\n/).filter((l) => l.trim());
  const header = split(lines[0]).map((h) => h.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, ''));
  const alias = {
    company: ['entreprise', 'societe', 'raisonsociale', 'company', 'nom'],
    siret: ['siret', 'siren', 'ice', 'identifiant', 'idetablissement'],
    contact: ['contact', 'nomducontact', 'decideur', 'prenomnom', 'nomprenom'],
    position: ['poste', 'fonction', 'position', 'titre'],
    phone: ['telephone', 'tel', 'phone', 'mobile', 'numero'],
    email: ['email', 'mail', 'courriel'],
    city: ['ville', 'city', 'commune'],
    sector: ['secteur', 'secteuractivite', 'activite', 'industry'],
  };
  const map = {};
  Object.entries(alias).forEach(([key, names]) => {
    const idx = header.findIndex((h) => names.some((n) => h === n || h.startsWith(n)));
    if (idx >= 0) map[key] = idx;
  });
  if (map.company == null || map.phone == null) {
    return { rows: [], error: 'Colonnes « Entreprise » et « Téléphone » obligatoires (en-tête CSV).' };
  }
  const rows = lines.slice(1).map((l) => {
    const c = split(l);
    const get = (k) => (map[k] != null ? c[map[k]] || '' : '');
    return { company: get('company'), siret: get('siret'), contact: get('contact'), position: get('position'), phone: get('phone'), email: get('email'), city: get('city'), sector: get('sector') };
  });
  return { rows, error: '' };
}

export default function Campaigns({ data, post }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', client: '', clientEmail: '', sector: '', angle: '', goal: 120, agents: [] });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [importFor, setImportFor] = useState(null);
  const [preview, setPreview] = useState(null);
  const [paste, setPaste] = useState('');
  const agentList = data.agents || [];
  const defaultAgent = agentList[0]?.id || '';
  const [assign, setAssign] = useState({ campaignId: '', agentId: '' });
  const activeAgent = (campaignId) => (assign.campaignId === campaignId ? assign.agentId : defaultAgent);
  const fileRef = useRef(null);

  const byCampaign = useMemo(() => {
    const map = {};
    data.prospects.forEach((p) => { (map[p.campaignId] = map[p.campaignId] || []).push(p); });
    return map;
  }, [data.prospects]);

  async function create(e) {
    e.preventDefault();
    setBusy(true); setErr(''); setMsg('');
    try {
      await post({ action: 'campaign.create', ...form, goal: Number(form.goal) });
      setMsg('Campagne créée.');
      setOpen(false);
      setForm({ name: '', client: '', clientEmail: '', sector: '', angle: '', goal: 120, agents: [] });
    } catch (e2) { setErr(e2.message); }
    setBusy(false);
  }

  async function toggle(c, status) {
    try { await post({ action: 'campaign.status', campaignId: c.id, status }); } catch (e2) { setErr(e2.message); }
  }

  async function readFile(file) {
    const text = await file.text();
    const out = parseCsv(text);
    if (out.error) { setErr(out.error); setPreview(null); return; }
    setErr('');
    setPreview(out.rows.slice(0, 500));
  }

  async function doImport() {
    if (!preview || !importFor) return;
    setBusy(true); setErr(''); setMsg('');
    try {
      const out = await post({ action: 'prospect.import', campaignId: importFor, rows: preview });
      setMsg(`${out.added} prospect(s) importé(s)${out.skipped ? `, ${out.skipped} ligne(s) ignorée(s)` : ''}.`);
      setPreview(null); setPaste(''); setImportFor(null);
      if (fileRef.current) fileRef.current.value = '';
    } catch (e2) { setErr(e2.message); }
    setBusy(false);
  }

  async function doAssign(id) { const campaignId = id; (void campaignId);
    const ids = (byCampaign[id] || []).filter((p) => p.stage === 'nouveau').map((p) => p.id);
    if (!ids.length) { setErr('Aucun prospect « à appeler » à assigner dans cette campagne.'); return; }
    setBusy(true); setErr(''); setMsg('');
    try {
      await post({ action: 'prospect.assign', ids, agentId: assign.agentId || defaultAgent });
      setMsg(`${ids.length} prospect(s) assigné(s) à ${(agentList.find((a) => a.id === (assign.agentId || defaultAgent)) || {}).name || 'l’agent'}.`);
    } catch (e2) { setErr(e2.message); }
    setBusy(false);
  }

  return (
    <>
      <div className="lp-top">
        <div>
          <h1>Campagnes & import de prospects</h1>
          <p>Une campagne par client (restaurant, café, hôtel…) : import CSV, répartition entre agents, suivi de l’objectif de leads qualifiés.</p>
        </div>
        <div className="lp-top-actions">
          <button className="lp-btn lp-btn-primary" type="button" onClick={() => setOpen(true)}>+ Nouvelle campagne</button>
        </div>
      </div>

      {err && <p className="lp-error" style={{ marginBottom: '.7rem' }}>{err}</p>}
      {msg && <p className="lp-ok" style={{ marginBottom: '.7rem' }}>{msg}</p>}

      <div className="lp-stack">
        {data.campaigns.map((c) => {
          const own = byCampaign[c.id] || [];
          const q = own.filter((p) => p.stage === 'qualifie').length;
          const pct = Math.min(100, Math.round((q / Math.max(1, c.goal)) * 100));
          return (
            <section className="lp-panel" key={c.id}>
              <div className="lp-panel-head">
                <div>
                  <h2>{c.name}</h2>
                  <span className="lp-muted">{c.client} · {c.clientEmail || 'e-mail client non renseigné'} · secteur {c.sector || '—'} · créée le {c.createdAt}</span>
                </div>
                <div className="lp-inline">
                  <span className={`lp-tag ${c.status === 'active' ? 'indigo' : 'neutral'}`}><span className="lp-dot" />{c.status === 'active' ? 'Active' : 'En pause'}</span>
                  <button className="lp-btn lp-btn-sm" type="button" onClick={() => toggle(c, c.status === 'active' ? 'paused' : 'active')}>
                    {c.status === 'active' ? 'Mettre en pause' : 'Reprendre'}
                  </button>
                  <button className="lp-btn lp-btn-sm lp-btn-primary" type="button" onClick={() => { setImportFor(c.id); setPreview(null); setPaste(''); }}>
                    Importer un CSV
                  </button>
                </div>
              </div>
              <div className="lp-panel-body" style={{ display: 'grid', gap: '.7rem' }}>
                <div className="lp-inline" style={{ gap: '1.5rem' }}>
                  <span><b>{own.length}</b> <span className="lp-muted">prospects</span></span>
                  <span><b>{own.filter((p) => p.stage === 'nouveau').length}</b> <span className="lp-muted">à appeler</span></span>
                  <span><b>{q}</b> <span className="lp-muted">qualifiés</span></span>
                  <span><b>{own.filter((p) => p.stage === 'a_rappeler').length}</b> <span className="lp-muted">à rappeler</span></span>
                  <span><b>{own.filter((p) => p.stage === 'barrage').length}</b> <span className="lp-muted">barrages</span></span>
                  <span className="lp-muted">Objectif : {c.goal} leads</span>
                </div>
                <div className="lp-bar-row" style={{ gridTemplateColumns: 'minmax(0,1fr) 46px' }}>
                  <div className="track"><div className="fill" style={{ width: `${pct}%` }} /></div><b>{pct}%</b>
                </div>
                <div className="lp-inline">
                  <span className="lp-muted">Assigner les prospects non appelés à :</span>
                  <select className="lp-select-sm" value={activeAgent(c.id)} onChange={(e) => setAssign({ campaignId: c.id, agentId: e.target.value })}>
                    {agentList.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                  <button className="lp-btn lp-btn-sm" type="button" onClick={() => doAssign(c.id)} disabled={busy}>Assigner</button>
                  <a className="lp-btn lp-btn-sm" href={`/api/leadpulse/export?campaign=${c.id}&scope=qualifie`}>Export CSV des qualifiés</a>
                  <a className="lp-btn lp-btn-sm" href={`/api/leadpulse/export?campaign=${c.id}&scope=all`}>Export complet</a>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {open && (
        <div className="lp-modal" role="dialog" aria-modal="true" aria-label="Nouvelle campagne">
          <div className="lp-modal-card">
            <button className="lp-btn lp-btn-sm lp-modal-close" type="button" onClick={() => setOpen(false)}>Fermer</button>
            <h3>Nouvelle campagne client</h3>
            <p className="lp-help">Exemples : « Campagne Restaurants Casablanca », « Campagne Cafés Rabat », « Campagne Hôtels Marrakech ».</p>
            <form className="lp-form" onSubmit={create} style={{ marginTop: '.9rem' }}>
              <label>Nom de la campagne<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={3} /></label>
              <label>Client final<input value={form.client} onChange={(e) => setForm({ ...form, client: e.target.value })} required /></label>
              <label>E-mail du client<input type="email" value={form.clientEmail} onChange={(e) => setForm({ ...form, clientEmail: e.target.value })} /></label>
              <label>Secteur<input value={form.sector} onChange={(e) => setForm({ ...form, sector: e.target.value })} placeholder="Restaurants, cafés, riads…" /></label>
              <label>Angle d’accroche (utilisé dans le script)<input value={form.angle} onChange={(e) => setForm({ ...form, angle: e.target.value })} placeholder="les aides 2026 pour l’isolation" /></label>
              <label>Objectif de leads qualifiés<input type="number" min="1" max="5000" value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} /></label>
              <button className="lp-btn lp-btn-primary" type="submit" disabled={busy}>{busy ? 'Création…' : 'Créer la campagne'}</button>
            </form>
          </div>
        </div>
      )}

      {importFor && (
        <div className="lp-modal" role="dialog" aria-modal="true" aria-label="Importer des prospects">
          <div className="lp-modal-card">
            <button className="lp-btn lp-btn-sm lp-modal-close" type="button" onClick={() => { setImportFor(null); setPreview(null); }}>Fermer</button>
            <h3>Importer des prospects</h3>
            <p className="lp-help">Colonnes attendues : Entreprise, SIRET, Contact, Poste, Téléphone, E-mail, Ville, Secteur. Séparateur <code>;</code> ou <code>,</code>. Seules Entreprise et Téléphone sont obligatoires.</p>
            <div className="lp-inline" style={{ margin: '.8rem 0' }}>
              <input ref={fileRef} type="file" accept=".csv,text/csv,text/plain" onChange={(e) => e.target.files?.[0] && readFile(e.target.files[0])} />
              <button className="lp-btn lp-btn-sm" type="button" onClick={() => {
                const blob = new Blob([TEMPLATE], { type: 'text/csv;charset=utf-8' });
                const a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = 'modele-prospects-maroc.csv';
                a.click();
                URL.revokeObjectURL(a.href);
              }}>Télécharger le modèle CSV</button>
            </div>
            <label className="lp-field">Ou collez vos lignes CSV
              <textarea value={paste} onChange={(e) => { setPaste(e.target.value); const out = parseCsv(e.target.value); setPreview(out.error ? null : out.rows.slice(0, 500)); setErr(out.error); }} placeholder={TEMPLATE} />
            </label>
            {preview && (
              <div style={{ marginTop: '.7rem' }}>
                <p className="lp-ok">{preview.length} ligne(s) prête(s) à importer.</p>
                <div className="lp-scroll" style={{ maxHeight: 220, marginTop: '.5rem' }}>
                  <table className="lp-table">
                    <thead><tr><th>Entreprise</th><th>ICE / SIRET</th><th>Contact</th><th>Téléphone</th><th>Ville</th></tr></thead>
                    <tbody>{preview.slice(0, 12).map((r, i) => (
                      <tr key={i}><td>{r.company}</td><td className="lp-mono">{r.siret}</td><td>{r.contact}</td><td className="lp-mono">{r.phone}</td><td>{r.city}</td></tr>
                    ))}</tbody>
                  </table>
                </div>
                <button className="lp-btn lp-btn-primary" type="button" style={{ marginTop: '.7rem' }} onClick={doImport} disabled={busy}>
                  {busy ? 'Import…' : `Importer ${preview.length} prospect(s)`}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
