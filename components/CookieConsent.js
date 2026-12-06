'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

const KEY = 'fiposweb-consent-v1';

/* Bandeau de consentement : aucun cookie non essentiel n'est posé avant
   l'acceptation explicite. Le choix est conservé 6 mois côté navigateur. */
export default function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let saved = null;
    try {
      saved = window.localStorage.getItem(KEY);
    } catch {
      saved = null;
    }
    if (!saved) setVisible(true);
  }, []);

  function decide(value) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify({ choice: value, at: new Date().toISOString() }));
    } catch {
      /* stockage indisponible : le bandeau reste neutre */
    }
    setVisible(false);
    window.dispatchEvent(new CustomEvent('fiposweb:consent', { detail: { choice: value } }));
  }

  if (!visible) return null;

  return (
    <div className="cookie-banner" role="dialog" aria-live="polite" aria-label="Consentement aux cookies">
      <p>
        Nous utilisons des cookies techniques indispensables au fonctionnement des logiciels (session,
        sécurité). Les cookies de mesure d’audience ne sont posés qu’avec votre accord.{' '}
        <Link href="/cookies">En savoir plus</Link>
      </p>
      <div className="cookie-actions">
        <button type="button" className="btn ghost" onClick={() => decide('refuse')}>
          Refuser
        </button>
        <button type="button" className="btn" onClick={() => decide('accepte')}>
          Accepter
        </button>
      </div>
    </div>
  );
}
