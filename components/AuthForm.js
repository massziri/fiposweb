'use client';
import { useEffect, useState } from 'react';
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

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get('refus')) {
      setError(
        base === '/comptabilite'
          ? 'Ce compte n’a pas accès à FIPOSWEB Comptabilité. Utilisez un compte Comptabilité.'
          : 'Ce compte n’a pas accès à FIPOSWEB Caisse. Utilisez un compte Caisse.'
      );
    }
  }, [base]);

  async function submit(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError('');
    setDone('');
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
      <form className="form" onSubmit={submit}>
        <label>
          E-mail
          <input type="email" name="email" required maxLength={200} autoComplete="email" />
        </label>
        <label>
          Mot de passe
          <input
            type="password"
            name="password"
            required
            minLength={8}
            maxLength={128}
            autoComplete={signup ? 'new-password' : 'current-password'}
          />
        </label>
        <button className="btn" type="submit" disabled={busy}>
          {busy ? 'Veuillez patienter…' : signup ? 'Créer mon compte' : 'Se connecter'}
        </button>
        {error && (
          <p className="form-status err" role="alert">
            {error}
          </p>
        )}
        {done && (
          <p className="form-status ok" role="status">
            {done}
          </p>
        )}
      </form>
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
