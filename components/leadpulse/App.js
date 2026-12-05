'use client';

import { useEffect, useMemo, useState } from 'react';
import Dashboard from './Dashboard';
import Campaigns from './Campaigns';
import Desk from './Desk';
import AiLab from './AiLab';
import Portal from './Portal';

const NAV = [
  ['dashboard', '◧', 'Tableau de bord'],
  ['campaigns', '▤', 'Campagnes & import'],
  ['desk', '☎', 'Poste agent'],
  ['ai', '✦', 'Assistant IA'],
  ['portal', '⤓', 'Portail client'],
];

export default function App({ user }) {
  const [tab, setTab] = useState(user.role === 'agent' ? 'desk' : 'dashboard');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch('/api/leadpulse/state', { cache: 'no-store' });
      if (res.status === 401) {
        window.location.href = '/leadpulse/login';
        return;
      }
      const out = await res.json().catch(() => null);
      if (!res.ok || !out?.ok) {
        setError(out?.error || 'Chargement impossible.');
      } else {
        setData(out);
        setError('');
      }
    } catch {
      setError('Le service est momentanément indisponible.');
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function post(payload) {
    const res = await fetch('/api/leadpulse/state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const out = await res.json().catch(() => null);
    if (!res.ok || !out?.ok) {
      if (res.status === 401) window.location.href = '/leadpulse/login';
      throw new Error(out?.error || 'Action refusée.');
    }
    const { ok, error: _e, ...rest } = out;
    if (rest.prospects) setData(rest);
    return rest;
  }

  async function logout() {
    await fetch('/api/leadpulse/session', { method: 'DELETE' });
    window.location.href = '/leadpulse/login';
  }

  const stats = useMemo(() => {
    if (!data) return null;
    const qual = data.prospects.filter((p) => p.stage === 'qualifie').length;
    return { total: data.prospects.length, qual };
  }, [data]);

  return (
    <div className="lp-root">
      <div className="lp-shell">
        <aside className="lp-side">
          <div className="lp-brand">
            <span className="lp-logo" aria-hidden="true">LP</span>
            <span>
              <strong>LeadPulse <i>MA</i></strong>
              <small>Prospection B2B France</small>
            </span>
          </div>
          <nav className="lp-nav" aria-label="Navigation LeadPulse">
            {NAV.filter(([id]) => user.role === 'manager' || ['desk', 'ai'].includes(id)).map(([id, ico, label]) => (
              <button key={id} type="button" className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
                <span className="ico" aria-hidden="true">{ico}</span>
                {label}
              </button>
            ))}
          </nav>
          <div className="lp-side-foot">
            <a className="lp-btn lp-btn-sm" href="/" style={{ display: 'block', textAlign: 'center', textDecoration: 'none' }}>← Site FIPOSWEB</a>
            <div className="who">
              <b>{user.name}</b>
              {user.role === 'manager' ? 'Manager / Admin' : 'Téléprospecteur'}
              {stats && <span> · {stats.qual} leads qualifiés / {stats.total}</span>}
            </div>
            <button type="button" className="lp-btn lp-btn-sm" onClick={logout}>Se déconnecter</button>
          </div>
        </aside>

        <main className="lp-main">
          {error && <p className="lp-error" role="alert" style={{ marginBottom: '.8rem' }}>{error}</p>}
          {loading && !data && <p className="lp-muted">Chargement des données de prospection…</p>}
          {data && (
            <>
              {tab === 'dashboard' && <Dashboard data={data} />}
              {tab === 'campaigns' && <Campaigns data={data} post={post} />}
              {tab === 'desk' && <Desk data={data} post={post} user={user} />}
              {tab === 'ai' && <AiLab data={data} post={post} />}
              {tab === 'portal' && <Portal data={data} />}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
