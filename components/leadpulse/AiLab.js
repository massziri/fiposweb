'use client';

import { useMemo, useState } from 'react';

const LABEL = { qualifie: 'RDV pris', a_rappeler: 'À rappeler', barrage: 'Barrage', perdu: 'Pas intéressé', faux: 'Faux numéro', nouveau: 'À appeler' };
const OBJECTION_LABEL = {
  mail: '« Envoyez-moi un mail »', temps: '« Je n’ai pas le temps »', prestataire: '« On a déjà un prestataire »',
  rappeler: '« Rappelez plus tard »', prix: '« C’est trop cher »', decision: '« Ce n’est pas moi qui décide »',
};

const SAMPLE = `Appel avec le gérant, très ouvert. Il cherche à réduire le temps de traitement des devis et veut digitaliser le suivi commercial avant le printemps.
Budget validé pour le premier trimestre, il demande un devis écrit et souhaite une démonstration. Il valide avec son DAF mais il est décideur sur le sujet.
Rendez-vous possible mardi matin.`;

export default function AiLab({ data, post }) {
  const [selected, setSelected] = useState(data.prospects[0]?.id || '');
  const [notes, setNotes] = useState('');
  const [slot, setSlot] = useState('mardi 9 h 30');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState('');

  const prospect = useMemo(() => data.prospects.find((p) => p.id === selected) || null, [data.prospects, selected]);
  const campaign = prospect ? data.campaigns.find((c) => c.id === prospect.campaignId) : null;
  const history = prospect ? data.calls.filter((c) => c.prospectId === prospect.id).sort((a, b) => (a.at < b.at ? 1 : -1)) : [];

  async function run() {
    if (!prospect) { setErr('Choisissez un prospect.'); return; }
    setBusy(true); setErr(''); setResult(null);
    try {
      const out = await post({ action: 'ai.analyze', prospectId: prospect.id, notes, slot });
      setResult(out.analysis);
      setNotes('');
    } catch (e) { setErr(e.message); }
    setBusy(false);
  }

  async function copy(text, key) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(''), 1800);
    } catch { setErr('Copie impossible : sélectionnez le texte manuellement.'); }
  }

  return (
    <>
      <div className="lp-top">
        <div>
          <h1>Assistant IA de qualification</h1>
          <p>Collez vos notes d’appel : l’assistant produit un résumé structuré, un score de lead, les objections et l’e-mail de confirmation de RDV.</p>
        </div>
        <div className="lp-top-actions">
          <span className="lp-tag indigo">Analyse déterministe · sans clé externe</span>
        </div>
      </div>

      {err && <p className="lp-error" style={{ marginBottom: '.7rem' }}>{err}</p>}

      <div className="lp-grid-2">
        <section className="lp-panel">
          <div className="lp-panel-head"><h2>Notes brutes de l’appel</h2></div>
          <div className="lp-panel-body" style={{ display: 'grid', gap: '.7rem' }}>
            <label className="lp-field">Prospect
              <select value={selected} onChange={(e) => { setSelected(e.target.value); setResult(null); }}>
                {data.prospects.slice(0, 120).map((p) => (
                  <option key={p.id} value={p.id}>{p.company} — {p.contact} ({LABEL[p.stage] || p.stage})</option>
                ))}
              </select>
            </label>
            {prospect && (
              <p className="lp-help">
                {prospect.company} · {prospect.contact}{prospect.position ? ` (${prospect.position})` : ''} · {prospect.city} · {campaign?.name}<br />
                {history.length} appel(s) précédent(s){history[0] ? `, dernier le ${history[0].at.replace('T', ' à ')}` : ''}.
              </p>
            )}
            <label className="lp-field">Notes d’appel (ou transcription)
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={SAMPLE} style={{ minHeight: 170 }} />
            </label>
            <div className="lp-inline">
              <button type="button" className="lp-btn lp-btn-sm" onClick={() => setNotes(SAMPLE)}>Exemple de notes</button>
              <span className="lp-muted">{notes.length} caractère(s)</span>
            </div>
            <label className="lp-field">Créneau à confirmer
              <input value={slot} onChange={(e) => setSlot(e.target.value)} placeholder="mardi 9 h 30" />
            </label>
            <button type="button" className="lp-btn lp-btn-primary" onClick={run} disabled={busy || !prospect}>
              {busy ? 'Analyse en cours…' : 'Analyser et générer'}
            </button>
          </div>
        </section>

        <section className="lp-panel">
          <div className="lp-panel-head"><h2>Résultat de l’analyse</h2>
            {result && <span className={`lp-tag ${result.score === 'chaud' ? 'chaud' : result.score === 'tiede' ? 'tiede' : 'froid'}`}>Lead {result.score}</span>}
          </div>
          <div className="lp-panel-body" style={{ display: 'grid', gap: '.7rem' }}>
            {!result && <p className="lp-muted">Le résultat s’affichera ici : résumé, score, objections détectées et e-mail prêt à envoyer.</p>}
            {result && (
              <>
                <div className="lp-ai-out">
                  <span className="lp-muted">Résumé structuré</span>
                  <pre>{result.summary}</pre>
                </div>
                <div>
                  <span className="lp-muted">Objections détectées</span>
                  <div className="lp-inline" style={{ marginTop: '.3rem' }}>
                    {result.objections.length === 0 && <span className="lp-tag neutral">Aucune objection explicite</span>}
                    {result.objections.map((o) => <span key={o} className="lp-tag tiele" style={{ background: '#fef4e2', color: '#96610b' }}>{OBJECTION_LABEL[o] || o}</span>)}
                  </div>
                </div>
                {result.keywords?.length > 0 && (
                  <p className="lp-help">Signaux repérés : {result.keywords.join(', ')}.</p>
                )}
                <div className="lp-ai-email">
                  <div className="lp-inline" style={{ justifyContent: 'space-between' }}>
                    <span className="lp-muted">E-mail de confirmation de RDV</span>
                    <button type="button" className="lp-btn lp-btn-sm" onClick={() => copy(result.email, 'email')}>{copied === 'email' ? 'Copié' : 'Copier'}</button>
                  </div>
                  <pre style={{ whiteSpace: 'pre-wrap', color: '#42526b' }}>{result.email}</pre>
                </div>
              </>
            )}
          </div>
        </section>
      </div>

      <section className="lp-panel" style={{ marginTop: '1rem' }}>
        <div className="lp-panel-head"><h2>Dernières analyses</h2><span className="lp-muted">{data.aiRuns.length} enregistrée(s)</span></div>
        <div className="lp-panel-body" style={{ padding: 0 }}>
          {data.aiRuns.length === 0 ? (
            <p className="lp-muted" style={{ padding: '1rem' }}>Aucune analyse encore enregistrée.</p>
          ) : (
            <div className="lp-scroll">
              <table className="lp-table">
                <thead><tr><th>Date</th><th>Prospect</th><th>Score</th><th>Résumé</th></tr></thead>
                <tbody>
                  {data.aiRuns.map((r) => {
                    const p = data.prospects.find((x) => x.id === r.prospectId);
                    return (
                      <tr key={r.id}>
                        <td className="lp-mono">{r.at.slice(0, 16).replace('T', ' ')}</td>
                        <td>{p ? p.company : '—'}</td>
                        <td><span className={`lp-tag ${r.score === 'chaud' ? 'chaud' : r.score === 'tiede' ? 'tiede' : 'froid'}`}>{r.score}</span></td>
                        <td style={{ maxWidth: 420 }}><span className="lp-muted">{r.summary.split('\n')[0]}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
