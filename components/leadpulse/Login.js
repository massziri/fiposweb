'use client';

import { useState } from 'react';
import PasswordInput from '../PasswordInput';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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

  return (
    <div className="lp-auth">
      <div className="lp-auth-card">
        <div className="lp-brand">
          <span className="lp-logo" aria-hidden="true">LP</span>
          <span>
            <strong>LeadPulse <i>MA</i></strong>
            <small>Prospection B2B Maroc · centre d’appels</small>
          </span>
        </div>
        <h1>Connexion à l’espace de prospection</h1>
        <p className="lp-muted">Admin, gérant ou téléprospecteur : un seul accès, des droits différents.</p>
        <form onSubmit={submit} className="lp-form">
          <label>
            Adresse e-mail
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
          </label>
          <label>
            Mot de passe
            <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          </label>
          {error && <p className="lp-error" role="alert">{error}</p>}
          <button className="lp-btn lp-btn-primary" type="submit" disabled={busy}>
            {busy ? 'Connexion…' : 'Se connecter'}
          </button>
        </form>
        <p className="lp-help" style={{marginTop:'1rem'}}><a href="/leadpulse/signup">Créer mon espace — 30 jours d’essai</a></p>
        <p className="lp-help" style={{marginTop:'.4rem'}}><a href="/leadpulse/mot-de-passe-oublie">Mot de passe oublié ?</a></p>
      </div>
      <div className="lp-auth-side">
        <h2>Des leads qualifiés, livrés propres à vos clients marocains.</h2>
        <ul>
          <li>Import de fichiers prospects (ICE, décideur, téléphone, ville, secteur).</li>
          <li>File d’appels du jour, script d’appel modifiable et gestion des objections.</li>
          <li>Résumé d’appel et score Chaud / Tiède / Froid générés automatiquement.</li>
          <li>Export CSV et rapport imprimable par campagne client.</li>
        </ul>
      </div>
    </div>
  );
}
