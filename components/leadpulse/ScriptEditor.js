'use client';

import { useEffect, useState } from 'react';

const DEFAULT = {
  ouverture: [], decouverte: [], closing: [], objections: [],
};

export default function ScriptEditor() {
  const [script, setScript] = useState(DEFAULT);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    fetch('/api/leadpulse/script', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => { if (alive && d?.ok) setScript(d.script); })
      .catch(() => { if (alive) setErr('Chargement impossible.'); });
    setLoading(false);
    return () => { alive = false; };
  }, []);

  const setList = (key, list) => setScript((s) => ({ ...s, [key]: list }));

  function ListEditor({ title, keyName, items, multiline = false }) {
    return (
      <div>
        <h3 style={{ fontSize: 13, color: '#42526b', marginBottom: '.4rem' }}>{title}</h3>
        {items.map((item, i) => (
          <div key={i} className="lp-inline" style={{ marginBottom: '.4rem', alignItems: 'flex-start' }}>
            {multiline ? (
              <label className="lp-field" style={{ flex: 1 }}>
                <textarea
                  value={typeof item === 'string' ? item : item.a}
                  onChange={(e) => {
                    const next = [...items];
                    next[i] = typeof item === 'string' ? e.target.value : { ...item, a: e.target.value };
                    setList(keyName, next);
                  }}
                />
              </label>
            ) : (
              <input
                style={{ flex: 1 }}
                value={typeof item === 'string' ? item : item.q}
                onChange={(e) => {
                  const next = [...items];
                  next[i] = typeof item === 'string' ? e.target.value : { ...item, q: e.target.value };
                  setList(keyName, next);
                }}
              />
            )}
            <button type="button" className="lp-btn lp-btn-sm" onClick={() => setList(keyName, items.filter((_, j) => j !== i))}>Supprimer</button>
          </div>
        ))}
        <button type="button" className="lp-btn lp-btn-sm" onClick={() => setList(keyName, [...items, multiline ? { q: '', a: '' } : ''])}>
          + Ajouter une ligne
        </button>
      </div>
    );
  }

  async function save() {
    setBusy(true); setErr(''); setMsg('');
    try {
      const res = await fetch('/api/leadpulse/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'script.save', script }),
      });
      const out = await res.json().catch(() => null);
      if (!res.ok || !out?.ok) { setErr(out?.error || 'Enregistrement refusé.'); } else {
        setScript(out.script);
        setMsg('Script d’appel enregistré. Il s’affiche immédiatement au poste des agents.');
      }
    } catch {
      setErr('Le service est momentanément indisponible.');
    }
    setBusy(false);
  }

  if (loading) return <p className="lp-muted">Chargement…</p>;

  return (
    <>
      <div className="lp-top">
        <div>
          <h1>Script d’appel</h1>
          <p>Personnalisez l’argumentaire complet. Variables disponibles : <code>{'{contact}'}</code>, <code>{'{company}'}</code>, <code>{'{agent}'}</code>, <code>{'{angle}'}</code> (angle de la campagne).</p>
        </div>
        <div className="lp-top-actions">
          <button className="lp-btn lp-btn-primary" type="button" onClick={save} disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer le script'}</button>
        </div>
      </div>
      {err && <p className="lp-error" style={{ marginBottom: '.7rem' }}>{err}</p>}
      {msg && <p className="lp-ok" style={{ marginBottom: '.7rem' }}>{msg}</p>}
      <div className="lp-grid-2">
        <section className="lp-panel">
          <div className="lp-panel-head"><h2>Ouverture · Découverte · Closing</h2></div>
          <div className="lp-panel-body lp-stack">
            <ListEditor title="1 · Ouverture" keyName="ouverture" items={script.ouverture} />
            <ListEditor title="2 · Découverte" keyName="decouverte" items={script.decouverte} />
            <ListEditor title="3 · Closing" keyName="closing" items={script.closing} />
          </div>
        </section>
        <section className="lp-panel">
          <div className="lp-panel-head"><h2>Réponses aux objections</h2></div>
          <div className="lp-panel-body lp-stack">
            {(script.objections || []).map((o, i) => (
              <div key={i} style={{ border: '1px solid #e2e8f2', borderRadius: 12, padding: '.7rem', display: 'grid', gap: '.45rem' }}>
                <label className="lp-field">Objection
                  <input
                    value={o.q}
                    onChange={(e) => {
                      const next = [...script.objections];
                      next[i] = { ...o, q: e.target.value };
                      setList('objections', next);
                    }}
                  />
                </label>
                <label className="lp-field">Réponse
                  <textarea
                    value={o.a}
                    onChange={(e) => {
                      const next = [...script.objections];
                      next[i] = { ...o, a: e.target.value };
                      setList('objections', next);
                    }}
                  />
                </label>
                <button type="button" className="lp-btn lp-btn-sm" onClick={() => setList('objections', script.objections.filter((_, j) => j !== i))}>Supprimer cette objection</button>
              </div>
            ))}
            <button type="button" className="lp-btn lp-btn-sm" onClick={() => setList('objections', [...(script.objections || []), { q: '', a: '' }])}>
              + Ajouter une objection
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
