'use client';

import { useEffect, useMemo, useState } from 'react';


const LABEL = { qualifie: 'RDV pris', a_rappeler: 'À rappeler', barrage: 'Barrage', perdu: 'Pas intéressé', faux: 'Faux numéro', nouveau: 'À appeler' };

export default function Desk({ data, post, user }) {
  const queue = useMemo(() => {
    const rank = { nouveau: 0, a_rappeler: 1, qualifie: 2, barrage: 3, perdu: 4, faux: 5 };
    return [...data.prospects].sort((a, b) => (rank[a.stage] - rank[b.stage]) || (b.attempts - a.attempts));
  }, [data.prospects]);

  const [selected, setSelected] = useState(null);
  const [tab, setTab] = useState('script');
  const [notes, setNotes] = useState('');
  const [callback, setCallback] = useState('');
  const [flash, setFlash] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);

  const [script, setScript] = useState(null);
  useEffect(() => {
    fetch('/api/leadpulse/script', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => { if (d?.ok) setScript(d.script); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selected && queue.length) setSelected(queue[0].id);
  }, [queue, selected]);

  useEffect(() => {
    if (!running) return undefined;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [running]);

  const prospect = queue.find((p) => p.id === selected) || queue[0] || null;
  const campaign = prospect ? data.campaigns.find((c) => c.id === prospect.campaignId) : null;
  const history = prospect ? data.calls.filter((c) => c.prospectId === prospect.id).sort((a, b) => (a.at < b.at ? 1 : -1)) : [];

  function pick(id) {
    setSelected(id); setNotes(''); setFlash(''); setErr(''); setSeconds(0); setRunning(false); setTab('script');
    const p = queue.find((x) => x.id === id);
    setCallback(p?.callbackAt ? p.callbackAt.slice(0, 16) : '');
  }

  useEffect(() => {
    if (prospect) setCallback(prospect.callbackAt ? prospect.callbackAt.slice(0, 16) : '');
  }, [prospect?.id]);

  async function qualify(outcome) {
    if (!prospect || busy) return;
    setBusy(true); setErr(''); setFlash('');
    try {
      await post({
        action: 'call.log',
        prospectId: prospect.id,
        outcome,
        durationSec: seconds || 120,
        callbackAt: callback || undefined,
        notes,
      });
      setFlash(`Résultat enregistré : ${LABEL[{ rdv: 'qualifie', rappel: 'a_rappeler', barrage: 'barrage', refus: 'perdu', faux: 'faux' }[outcome]]}.`);
      setRunning(false);
    } catch (e) { setErr(e.message); }
    setBusy(false);
  }

  const fill = (text) => (text || '')
    .replace(/\{contact\}/g, prospect?.contact || '')
    .replace(/\{company\}/g, prospect?.company || '')
    .replace(/\{angle\}/g, campaign?.angle || 'votre activité');

  if (!prospect) return <p className="lp-muted">Aucun prospect dans votre file pour le moment.</p>;

  return (
    <>
      <div className="lp-top">
        <div>
          <h1>Poste de prospection</h1>
          <p>{queue.length} prospects dans votre file · {data.campaigns.length} campagne(s) accessible(s)</p>
        </div>
        <div className="lp-top-actions">
          <span className="lp-tag indigo">Chronomètre {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</span>
          <button className="lp-btn lp-btn-sm" type="button" onClick={() => setRunning((v) => !v)}>{running ? 'Pause' : 'Démarrer l’appel'}</button>
          <button className="lp-btn lp-btn-sm" type="button" onClick={() => { setSeconds(0); setRunning(false); }}>Réinitialiser</button>
        </div>
      </div>

      {err && <p className="lp-error" style={{ marginBottom: '.6rem' }}>{err}</p>}
      {flash && <p className="lp-ok" style={{ marginBottom: '.6rem' }}>{flash}</p>}

      <div className="lp-desk">
        <div className="lp-queue">
          <div className="lp-queue-head"><span>File d’appels du jour</span><span className="lp-muted">{queue.filter((p) => p.stage === 'nouveau' || p.stage === 'a_rappeler').length} à faire</span></div>
          <div className="lp-queue-list">
            {queue.map((p) => (
              <button key={p.id} type="button" className={`lp-qitem ${p.id === prospect.id ? 'on' : ''}`} onClick={() => pick(p.id)}>
                <b>{p.contact}</b>
                <span>{p.company} · {p.city}</span>
                <span style={{ display: 'block', marginTop: '.2rem' }}>
                  <span className={`lp-tag ${p.score === 'chaud' ? 'chaud' : p.score === 'tiede' ? 'tiede' : p.score === 'froid' ? 'froid' : 'neutral'}`}>{LABEL[p.stage] || p.stage}</span>
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="lp-fiche">
          <div className="lp-fiche-head">
            <h2>{prospect.company}</h2>
            <div className="lp-fiche-meta">
              <span><b>{prospect.contact}</b>{prospect.position ? ` · ${prospect.position}` : ''}</span>
              <span className="lp-mono">{prospect.phone}</span>
              <span>{prospect.email || 'e-mail non renseigné'}</span>
              <span>{prospect.city} · {prospect.sector}</span>
              <span className="lp-mono">SIRET {prospect.siret || '—'}</span>
              <span className={`lp-tag ${prospect.score === 'chaud' ? 'chaud' : prospect.score === 'tiede' ? 'tiede' : prospect.score === 'froid' ? 'froid' : 'neutral'}`}>{prospect.score ? `Lead ${prospect.score}` : 'Non qualifié'}</span>
            </div>
            <div className="lp-fiche-meta"><span>{campaign?.name}</span><span>Client : {campaign?.client}</span><span>{prospect.attempts} tentative(s)</span></div>
          </div>

          <div className="lp-tabs">
            {[['script', 'Script d’appel'], ['objections', 'Objections'], ['historique', 'Historique'], ['notes', 'Notes & IA']].map(([id, name]) => (
              <button key={id} type="button" className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{name}</button>
            ))}
          </div>

          <div className="lp-tab-body">
            {tab === 'script' && (
              <>
                {(script ? [['1 · Ouverture', script.ouverture], ['2 · Découverte', script.decouverte], ['3 · Closing', script.closing]] : []).map(([title, lines]) => (
                  <div key={title}>
                    <h3 style={{ fontSize: 13, color: '#42526b', marginBottom: '.35rem' }}>{title}</h3>
                    <ul className="lp-script">
                      {(lines || []).map((line, i) => <li key={i}>{fill(line)}</li>)}
                    </ul>
                  </div>
                ))}
                {!script && <p className="lp-muted">Chargement du script…</p>}
              </>
            )}

            {tab === 'objections' && (
              <div className="lp-objections">
                {!(script?.objections || []).length && <p className="lp-muted">Aucune objection configurée. Le gérant peut les définir dans « Script d’appel ».</p>}
                {(script?.objections || []).map((o, i) => (
                  <details key={i}>
                    <summary>{o.q}</summary>
                    <p>{o.a}</p>
                  </details>
                ))}
              </div>
            )}

            {tab === 'historique' && (
              <div className="lp-history">
                {history.length === 0 && <p className="lp-muted">Aucun appel enregistré pour ce prospect.</p>}
                {history.map((c) => (
                  <div key={c.id}>
                    <span>{c.at.replace('T', ' à ')}</span>
                    <span>{LABEL[{ rdv: 'qualifie', rappel: 'a_rappeler', barrage: 'barrage', refus: 'perdu', faux: 'faux' }[c.outcome]] || c.outcome} · {Math.floor((c.durationSec || 0) / 60)} min</span>
                  </div>
                ))}
                {prospect.callbackAt && <p className="lp-muted">Rappel prévu : {prospect.callbackAt.replace('T', ' à ')}</p>}
              </div>
            )}

            {tab === 'notes' && (
              <>
                <label className="lp-field">Notes brutes de l’appel
                  <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ex. : intéressé par la solution, budget validé pour Q1, veut un devis écrit avant le 15." />
                </label>
                <p className="lp-help">Ces notes seront analysées par l’assistant (onglet « Assistant IA ») pour produire un résumé, un score et l’e-mail de confirmation.</p>
              </>
            )}

            <div>
              <h3 style={{ fontSize: 13, color: '#42526b', marginBottom: '.35rem' }}>Qualification rapide</h3>
              <div className="lp-qualif">
                <button type="button" className="rdv" onClick={() => qualify('rdv')} disabled={busy}>RDV pris <small>Qualifié · lead chaud</small></button>
                <button type="button" className="rappel" onClick={() => qualify('rappel')} disabled={busy}>À rappeler <small>Lead tiède</small></button>
                <button type="button" onClick={() => qualify('barrage')} disabled={busy}>Barrage secrétaire <small>Décideur non joint</small></button>
                <button type="button" onClick={() => qualify('refus')} disabled={busy}>Pas intéressé <small>Motif à préciser</small></button>
                <button type="button" onClick={() => qualify('faux')} disabled={busy}>Faux numéro <small>Sortir de la liste</small></button>
              </div>
              <label className="lp-field" style={{ marginTop: '.6rem' }}>Date et heure du rappel
                <input type="datetime-local" value={callback} onChange={(e) => setCallback(e.target.value)} />
              </label>
            </div>
          </div>
        </div>

        <div className="lp-panel">
          <div className="lp-panel-head"><h3>Fiche & résumé</h3></div>
          <div className="lp-panel-body" style={{ display: 'grid', gap: '.6rem' }}>
            <div>
              <span className="lp-muted">Score actuel</span>
              <div className="lp-score-big">
                <b>{prospect.score || '—'}</b>
                <span className={`lp-tag ${prospect.score === 'chaud' ? 'chaud' : prospect.score === 'tiede' ? 'tiede' : prospect.score === 'froid' ? 'froid' : 'neutral'}`}>{prospect.score ? prospect.score.toUpperCase() : 'À QUALIFIER'}</span>
              </div>
            </div>
            <div>
              <span className="lp-muted">Résumé IA</span>
              <pre style={{ whiteSpace: 'pre-wrap', font: 'inherit', fontSize: 12.5, color: '#42526b', background: '#f7f9fd', borderRadius: 10, padding: '.6rem', marginTop: '.3rem' }}>
                {prospect.aiSummary || 'Aucune analyse encore. Ouvrez l’onglet « Notes & IA », collez vos notes puis lancez l’assistant.'}
              </pre>
            </div>
            <div className="lp-muted">Rappel : {prospect.callbackAt ? prospect.callbackAt.replace('T', ' à ') : 'non planifié'}</div>
            <div className="lp-muted">Dernier appel : {prospect.lastCallAt ? prospect.lastCallAt.replace('T', ' à ') : 'jamais appelé'}</div>
          </div>
        </div>
      </div>
    </>
  );
}
