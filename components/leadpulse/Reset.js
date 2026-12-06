'use client';

import { useState } from 'react';
import PasswordInput from '../PasswordInput';

export default function Reset({ token, email }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError('');
    try {
      const res = await fetch('/api/leadpulse/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reset-password', email, token, password }),
      });
      const out = await res.json().catch(() => null);
      if (!res.ok || !out?.ok) { setError(out?.error || 'Réinitialisation impossible.'); return; }
      setDone(true);
    } catch {
      setError('Le service est momentanément indisponible.');
    }
    setBusy(false);
  }

  const invalid = !token || !email;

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
        {invalid ? (
          <>
            <h1>Lien incomplet</h1>
            <p className="lp-muted">Ce lien de réinitialisation est incomplet. Ouvrez le dernier lien reçu par e-mail, ou demandez-en un nouveau.</p>
            <p className="lp-help" style={{ marginTop: '1rem' }}><a href="/leadpulse/mot-de-passe-oublie">Demander un nouveau lien</a></p>
          </>
        ) : done ? (
          <>
            <h1>Mot de passe mis à jour</h1>
            <p className="lp-ok" role="status">Votre nouveau mot de passe est actif. Vous pouvez vous connecter dès maintenant.</p>
            <p className="lp-help" style={{ marginTop: '1rem' }}><a href="/leadpulse/login">Se connecter</a></p>
          </>
        ) : (
          <>
            <h1>Choisir un nouveau mot de passe</h1>
            <p className="lp-muted">Compte : <b>{email}</b></p>
            <form onSubmit={submit} className="lp-form">
              <label>
                Nouveau mot de passe (10 caractères minimum)
                <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required minLength={10} />
              </label>
              {error && <p className="lp-error" role="alert">{error}</p>}
              <button className="lp-btn lp-btn-primary" type="submit" disabled={busy}>
                {busy ? 'Enregistrement…' : 'Enregistrer le nouveau mot de passe'}
              </button>
            </form>
          </>
        )}
      </div>
      <div className="lp-auth-side">
        <h2>Votre accès, rétabli en une minute.</h2>
        <ul>
          <li>Choisissez un mot de passe d’au moins 10 caractères.</li>
          <li>Ce lien ne fonctionne qu’une seule fois.</li>
          <li>Ensuite, connectez-vous normalement avec le nouveau mot de passe.</li>
        </ul>
      </div>
    </div>
  );
}
