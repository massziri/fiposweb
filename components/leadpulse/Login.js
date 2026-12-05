'use client';

import { useState } from 'react';

export default function Login({ demo }) {
  const [email, setEmail] = useState('karim.elamrani@leadpulse.ma');
  const [password, setPassword] = useState('Manager2026!');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/leadpulse/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const out = await res.json().catch(() => null);
      if (res.ok && out?.ok) {
        window.location.href = out.next || '/leadpulse';
        return;
      }
      setError(out?.error || 'Connexion impossible.');
    } catch {
      setError('Le service est momentanément indisponible.');
    }
    setBusy(false);
  }

  function fill(account) {
    setEmail(account.email);
    setPassword(account.password);
    setError('');
  }

  return (
    <div className="lp-auth">
      <div className="lp-auth-card">
        <div className="lp-brand">
          <span className="lp-logo" aria-hidden="true">LP</span>
          <span>
            <strong>LeadPulse <i>MA</i></strong>
            <small>Prospection B2B France · centre d’appels</small>
          </span>
        </div>
        <h1>Connexion à l’espace de prospection</h1>
        <p className="lp-muted">Manager ou téléprospecteur : un seul accès, des droits différents.</p>
        <form onSubmit={submit} className="lp-form">
          <label>
            Adresse e-mail
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
          </label>
          <label>
            Mot de passe
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          </label>
          {error && <p className="lp-error" role="alert">{error}</p>}
          <button className="lp-btn lp-btn-primary" type="submit" disabled={busy}>
            {busy ? 'Connexion…' : 'Se connecter'}
          </button>
        </form>
        <div className="lp-demo">
          <p>Comptes de démonstration — cliquez pour préremplir :</p>
          <div>
            {(demo || []).map((a) => (
              <button type="button" key={a.email} onClick={() => fill(a)} className="lp-chip">
                <b>{a.role === 'manager' ? 'Manager' : 'Agent'}</b> {a.name}
                <span>{a.email} · {a.password}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="lp-auth-side">
        <h2>Des leads qualifiés, livrés propres à vos clients français.</h2>
        <ul>
          <li>Import de fichiers prospects (SIRET, décideur, téléphone, ville, secteur).</li>
          <li>File d’appels du jour, script dynamique et gestion des objections.</li>
          <li>Résumé d’appel et score Chaud / Tiède / Froid générés automatiquement.</li>
          <li>Export CSV et rapport imprimable par campagne client.</li>
        </ul>
        <p className="lp-stats"><b>34</b> campagnes actives <b>90</b> prospects/jour <b>+27 %</b> de RDV</p>
      </div>
    </div>
  );
}
