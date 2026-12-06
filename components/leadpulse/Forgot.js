'use client';

import { useState } from 'react';

export default function Forgot() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError('');
    try {
      const res = await fetch('/api/leadpulse/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'forgot-password', email }),
      });
      const out = await res.json().catch(() => null);
      if (!res.ok || !out?.ok) { setError(out?.error || 'Envoi impossible.'); return; }
      setSent(true);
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
        <h1>Mot de passe oublié</h1>
        {sent ? (
          <>
            <p className="lp-ok" role="status">
              Si un compte existe pour cette adresse, un e-mail avec un lien de réinitialisation vient de partir.
              Vérifiez votre boîte de réception et vos indésirables.
            </p>
            <p className="lp-help" style={{ marginTop: '1rem' }}>
              Le lien est valable 1 heure et ne peut être utilisé qu’une seule fois.{' '}
              <a href="/leadpulse/login">Retour à la connexion</a>
            </p>
          </>
        ) : (
          <>
            <p className="lp-muted">Indiquez l’adresse e-mail de votre compte : vous recevrez un lien pour choisir un nouveau mot de passe.</p>
            <form onSubmit={submit} className="lp-form">
              <label>
                Adresse e-mail
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
              </label>
              {error && <p className="lp-error" role="alert">{error}</p>}
              <button className="lp-btn lp-btn-primary" type="submit" disabled={busy}>
                {busy ? 'Envoi…' : 'Recevoir le lien de réinitialisation'}
              </button>
            </form>
            <p className="lp-help" style={{ marginTop: '1rem' }}><a href="/leadpulse/login">Retour à la connexion</a></p>
          </>
        )}
      </div>
      <div className="lp-auth-side">
        <h2>Un souci de connexion&nbsp;?</h2>
        <ul>
          <li>Le lien de réinitialisation arrive par e-mail en quelques secondes.</li>
          <li>Il expire au bout d’une heure, pour votre sécurité.</li>
          <li>Vos données de prospection ne sont pas affectées.</li>
        </ul>
      </div>
    </div>
  );
}
