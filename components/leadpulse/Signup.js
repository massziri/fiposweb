'use client';

import { useState } from 'react';
import PasswordInput from '../PasswordInput';

/* Formulaire d'inscription : proposé uniquement tant qu'aucun compte n'existe
   (le premier compte créé devient Admin). Ensuite, l'Admin crée les comptes. */
export default function Signup() {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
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
        body: JSON.stringify({ action: 'signup', ...form }),
      });
      const out = await res.json().catch(() => null);
      if (res.ok && out?.ok) {
        window.location.href = out.next || '/leadpulse';
        return;
      }
      setError(out?.error || 'Inscription impossible.');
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
        <h1>Créer le compte administrateur</h1>
        <p className="lp-muted">
          Créez votre espace privé en tant qu’administrateur. Votre essai dure 30 jours.
        </p>
        <p className="lp-help">L’adresse IP de connexion peut être conservée à des fins de sécurité. <a href="/leadpulse/login">Déjà inscrit</a></p>
        <form onSubmit={submit} className="lp-form">
          <label>
            Nom complet
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} />
          </label>
          <label>
            Adresse e-mail
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="username" required />
          </label>
          <label>
            Mot de passe (10 caractères minimum)
            <PasswordInput value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" required minLength={10} />
          </label>
          {error && <p className="lp-error" role="alert">{error}</p>}
          <button className="lp-btn lp-btn-primary" type="submit" disabled={busy}>
            {busy ? 'Création…' : 'Créer mon compte Admin'}
          </button>
        </form>
      </div>
      <div className="lp-auth-side">
        <h2>Bienvenue dans LeadPulse MA.</h2>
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
