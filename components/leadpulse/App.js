'use client';

import { Component, useEffect, useState } from 'react';
import Dashboard from './Dashboard';
import Campaigns from './Campaigns';
import Desk from './Desk';
import AiLab from './AiLab';
import Portal from './Portal';
import Accounts from './Accounts';
import ScriptEditor from './ScriptEditor';

/* Garde-fou : si un écran plante, on affiche un message au lieu d'une page blanche. */
class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error('LeadPulse: erreur d’affichage', error?.message); }
  render() {
    if (this.state.error) {
      return (
        <div style={{ maxWidth: 640, margin: '3rem auto', background: '#fff', border: '1px solid #e2e8f2', borderRadius: 16, padding: '1.6rem' }}>
          <h2 style={{ fontSize: 18, marginBottom: '.5rem' }}>Un problème d’affichage est survenu.</h2>
          <p style={{ fontSize: 13.5, color: '#42526b', marginBottom: '.9rem' }}>
            L’écran n’a pas pu être rendu : {String(this.state.error?.message || this.state.error)}
          </p>
          <button
            type="button"
            className="lp-btn lp-btn-primary"
            onClick={() => { this.setState({ error: null }); window.location.reload(); }}
          >
            Recharger l’application
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const NAV = [
  ['dashboard', '◧', 'Tableau de bord'],
  ['campaigns', '▤', 'Campagnes & import'],
  ['desk', '☎', 'Poste agent'],
  ['ai', '✦', 'Assistant IA'],
  ['portal', '⤓', 'Portail client'],
];

export default function App({ user }) {
  const isManager = user.role === 'admin' || user.role === 'gerant';
  const [tab, setTab] = useState(isManager ? 'dashboard' : 'desk');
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

  const stats = data ? {
    total: data.prospects.length,
    qual: data.prospects.filter((p) => p.stage === 'qualifie').length,
  } : null;

  return (
    <div className="lp-root">
      <div className="lp-shell">
        <aside className="lp-side">
          <div className="lp-brand">
            <span className="lp-logo" aria-hidden="true">LP</span>
            <span>
              <strong>LeadPulse <i>MA</i></strong>
              <small>Prospection B2B Maroc</small>
            </span>
          </div>
          <nav className="lp-nav" aria-label="Navigation LeadPulse">
            {NAV.filter(([id]) => isManager || ['desk', 'ai'].includes(id)).map(([id, ico, label]) => (
              <button key={id} type="button" className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
                <span className="ico" aria-hidden="true">{ico}</span>
                {label}
              </button>
            ))}
            {isManager && (
              <>
                <button type="button" className={tab === 'script' ? 'on' : ''} onClick={() => setTab('script')}>
                  <span className="ico" aria-hidden="true">✎</span>
                  Script d’appel
                </button>
                <button type="button" className={tab === 'accounts' ? 'on' : ''} onClick={() => setTab('accounts')}>
                  <span className="ico" aria-hidden="true">👥</span>
                  Comptes
                </button>
              </>
            )}
          </nav>
          <div className="lp-side-foot">
            {user.superAdmin && <a className="lp-btn lp-btn-sm" href="/leadpulse/superadmin">Super-admin · Licences</a>}
            <a className="lp-btn lp-btn-sm" href="/" style={{ display: 'block', textAlign: 'center', textDecoration: 'none' }}>← Site FIPOSWEB</a>
            <div className="who">
              <b>{user.name}</b>
              {user.role === 'admin' ? 'Admin' : user.role === 'gerant' ? 'Gérant' : 'Téléprospecteur'}
              {stats && <span> · {stats.qual} leads qualifiés / {stats.total}</span>}
            </div>
            <button type="button" className="lp-btn lp-btn-sm" onClick={logout}>Se déconnecter</button>
          </div>
        </aside>

        <main className="lp-main">
          <ErrorBoundary>
            {error && <p className="lp-error" role="alert" style={{ marginBottom: '.8rem' }}>{error}</p>}
            {loading && !data && <p className="lp-muted">Chargement des données de prospection…</p>}
            {data && (
              <>
                {tab === 'dashboard' && <Dashboard data={data} />}
                {tab === 'campaigns' && <Campaigns data={data} post={post} />}
                {tab === 'desk' && <Desk data={data} post={post} user={user} />}
                {tab === 'ai' && <AiLab data={data} post={post} />}
                {tab === 'portal' && <Portal data={data} />}
                {tab === 'script' && <ScriptEditor />}
                {tab === 'accounts' && <Accounts me={user} />}
              </>
            )}
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
