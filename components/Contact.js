'use client';

import { useState } from 'react';

export default function Contact() {
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  async function onSubmit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setStatus('sending');
    setError('');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await res.json().catch(() => null);
      if (!res.ok || result?.ok !== true) {
        setStatus('error');
        setError(result?.message || 'Impossible de confirmer l’envoi. Réessayez plus tard.');
        return;
      }
      setStatus(result.emailed ? 'sent' : 'stored');
      form.reset();
    } catch {
      setStatus('error');
      setError('L’envoi a échoué. Réessayez dans un instant.');
    }
  }

  return (
    <section className="wrap section" id="contact" aria-labelledby="contact-titre">
      <div className="contact">
        <div>
          <p className="eyebrow">Contact</p>
          <h2 id="contact-titre">
            Un projet en tête ? <span className="accent">Parlons-en.</span>
          </h2>
          <p className="lead">Décrivez-nous votre besoin, vos priorités et le délai souhaité.</p>
        </div>
        <form className="form" onSubmit={onSubmit}>
          <input type="text" name="_honey" className="honey" tabIndex={-1} autoComplete="off" aria-hidden="true" />
          <div className="form-row">
            <label>
              Nom
              <input type="text" name="name" required maxLength={120} autoComplete="name" />
            </label>
            <label>
              E-mail
              <input type="email" name="email" required maxLength={200} autoComplete="email" />
            </label>
          </div>
          <label>
            Votre projet
            <textarea name="message" required maxLength={3000} rows={4} />
          </label>
          <button className="btn" type="submit" disabled={status === 'sending'}>
            {status === 'sending' ? 'Envoi en cours…' : 'Envoyer ma demande'}
          </button>
          {status === 'stored' && <p role="status">Votre demande a été enregistrée. La notification par e-mail n’a pas pu être envoyée.</p>}
          {status === 'sent' && (
            <p className="form-status ok" role="status">
              Merci ! Votre demande a bien été transmise. Nous revenons vers vous rapidement.
            </p>
          )}
          {status === 'error' && (
            <p className="form-status err" role="alert">
              {error}
            </p>
          )}
        </form>
      </div>
    </section>
  );
}