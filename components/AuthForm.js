'use client';
import { useState } from 'react';
import PasswordInput from './PasswordInput';
import Link from 'next/link';

export default function AuthForm({ mode, base = '/caisse', product = 'la caisse' }) {
  const signup = mode === 'signup';
  const nextParam = () =>
    typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('next');
  const alternate = (page) => {
    const next = nextParam();
    return `${base}/${page}${next ? `?next=${encodeURIComponent(next)}` : ''}`;
  };
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [notice, setNotice] = useState('');

  async function submit(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError('');
    setDone('');
    setNotice('');
    try {
      const res = await fetch(signup ? '/api/auth/signup' : '/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, app: base === '/comptabilite' ? 'comptabilite' : 'caisse' }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setError(data?.error || 'Une erreur est survenue. Réessayez.');
        return;
      }
      if (data.next === '/cuisine') {
        window.location.href = '/cuisine';
        return;
      }
      if (signup && data.lifetime) setNotice('Compte propriétaire : licence à vie activée.');
      else if (signup && data.trialDays) setNotice(`Essai de ${data.trialDays} jours activé sur ce compte.`);
      else if (!signup && data.daysLeft != null) setNotice(`Licence active — ${data.daysLeft} jour(s) restant(s).`);
      const next = nextParam();
      const allowed = next && next.startsWith('/') && !next.startsWith('//') ? next : base;
      window.location.href = allowed;
    } catch {
      setError('Service indisponible. Réessayez dans un instant.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-card">
      <p className="eyebrow">FIPOSWEB · {product}</p>
      <h1>{signup ? 'Créer un compte' : 'Connexion'}</h1>
      {signup && (
        <p className="muted">
          Essai gratuit de 30 jours, sans engagement. Aucun moyen de paiement demandé.
        </p>
      )}
      <form className="form" onSubmit={submit}>
        <label>
          E-mail
          <input type="email" name="email" required maxLength={200} autoComplete="email" />
        </label>
        <label>
          Mot de passe
          <PasswordInput name="password" required minLength={8} maxLength={128} autoComplete={signup ? 'new-password' : 'current-password'} />
        </label>
        <button className="btn" type="submit" disabled={busy}>
          {busy ? 'Veuillez patienter…' : signup ? 'Créer mon compte' : 'Se connecter'}
        </button>
        {error && (
          <p className="form-status err" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="form-status ok" role="status">
            {notice}
          </p>
        )}
        {done && (
          <p className="form-status ok" role="status">
            {done}
          </p>
        )}
      </form>
      {!signup && (
        <p className="muted" style={{ marginTop: '0.85rem' }}>
          <Link href={`${base}/mot-de-passe-oublie`} style={{ color: 'var(--blue)' }}>
            Mot de passe oublié&nbsp;?
          </Link>
        </p>
      )}
      <p className="muted" style={{ marginTop: '1rem' }}>
        {signup ? (
          <>
            Vous avez déjà un compte ?{' '}
            <Link href={alternate('login')} style={{ color: 'var(--blue)' }}>
              Se connecter
            </Link>
          </>
        ) : (
          <>
            Pas encore de compte ?{' '}
            <Link href={alternate('signup')} style={{ color: 'var(--blue)' }}>
              Créer un compte
            </Link>
          </>
        )}
      </p>
    </div>
  );
}

export function ForgotForm({ base, product }) {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState('');
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/auth/forgot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, app: base === '/comptabilite' ? 'comptabilite' : 'caisse' }),
      });
      const out = await res.json().catch(() => null);
      if (!res.ok || !out?.ok) {
        setError(out?.error || 'Envoi impossible. Réessayez.');
        return;
      }
      setSent(out.message || 'Si un compte existe pour cette adresse, un e-mail vient de partir.');
    } catch {
      setError('Service indisponible. Réessayez dans un instant.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-card">
      <p className="eyebrow">FIPOSWEB · {product}</p>
      <h1>Mot de passe oublié</h1>
      {sent ? (
        <>
          <p className="form-status ok" role="status">{sent}</p>
          <p className="muted" style={{ marginTop: '1rem' }}>
            Le lien est valable 1 heure et ne peut servir qu’une fois.{' '}
            <Link href={`${base}/login`} style={{ color: 'var(--blue)' }}>Retour à la connexion</Link>
          </p>
        </>
      ) : (
        <>
          <p className="muted">
            Indiquez l’adresse e-mail de votre compte : vous recevrez un lien pour choisir un nouveau mot de passe.
          </p>
          <form className="form" onSubmit={submit}>
            <label>
              E-mail
              <input
                type="email"
                name="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                maxLength={200}
                autoComplete="username"
              />
            </label>
            <button className="btn" type="submit" disabled={busy}>
              {busy ? 'Envoi…' : 'Recevoir le lien de réinitialisation'}
            </button>
            {error && <p className="form-status err" role="alert">{error}</p>}
          </form>
          <p className="muted" style={{ marginTop: '1rem' }}>
            <Link href={`${base}/login`} style={{ color: 'var(--blue)' }}>Retour à la connexion</Link>
          </p>
        </>
      )}
    </div>
  );
}

export function ResetForm({ base, product, token, email }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const invalid = !token || !email;

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/auth/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, token, password }),
      });
      const out = await res.json().catch(() => null);
      if (!res.ok || !out?.ok) {
        setError(out?.error || 'Réinitialisation impossible.');
        return;
      }
      setDone(true);
    } catch {
      setError('Service indisponible. Réessayez dans un instant.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-card">
      <p className="eyebrow">FIPOSWEB · {product}</p>
      {invalid ? (
        <>
          <h1>Lien incomplet</h1>
          <p className="muted">
            Ce lien de réinitialisation est incomplet. Ouvrez le dernier lien reçu par e-mail, ou demandez-en un nouveau.
          </p>
          <p className="muted" style={{ marginTop: '1rem' }}>
            <Link href={`${base}/mot-de-passe-oublie`} style={{ color: 'var(--blue)' }}>
              Demander un nouveau lien
            </Link>
          </p>
        </>
      ) : done ? (
        <>
          <h1>Mot de passe mis à jour</h1>
          <p className="form-status ok" role="status">
            Votre nouveau mot de passe est actif. Vous pouvez vous connecter dès maintenant.
          </p>
          <p className="muted" style={{ marginTop: '1rem' }}>
            <Link href={`${base}/login`} style={{ color: 'var(--blue)' }}>Se connecter</Link>
          </p>
        </>
      ) : (
        <>
          <h1>Choisir un nouveau mot de passe</h1>
          <p className="muted">Compte : <b>{email}</b></p>
          <form className="form" onSubmit={submit}>
            <label>
              Nouveau mot de passe (8 caractères minimum)
              <PasswordInput
                name="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={128}
              />
            </label>
            <button className="btn" type="submit" disabled={busy}>
              {busy ? 'Enregistrement…' : 'Enregistrer le nouveau mot de passe'}
            </button>
            {error && <p className="form-status err" role="alert">{error}</p>}
          </form>
          <p className="muted" style={{ marginTop: '1rem' }}>
            Ce lien ne fonctionne qu’une seule fois et expire au bout d’une heure.
          </p>
        </>
      )}
    </div>
  );
}
