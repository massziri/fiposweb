'use client';

import { useEffect, useState } from 'react';

const defaultSlides = [
  ['/images/caisse-1.webp', 'Terminal de paiement FIPOSWEB Caisse sur un comptoir'],
  ['/images/caisse-2.webp', 'Interface FIPOSWEB Caisse : plan de salle, menu et ticket en cours'],
  ['/images/caisse-3.webp', 'Écran de caisse et écran cuisine reliés pour suivre les commandes'],
];

export default function Showcase({ slides = defaultSlides, label = 'Aperçus du logiciel FIPOSWEB Caisse' }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => setIndex((v) => (v + 1) % slides.length), 4000);
    return () => clearInterval(timer);
  }, [paused]);

  return (
    <div
      className="showcase"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      role="region"
      aria-roledescription="carrousel"
      aria-label={label}
    >
      {slides.map(([src, alt], n) => (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          key={src}
          src={src}
          alt={alt}
          loading={n === 0 ? 'eager' : 'lazy'}
          className={n === index ? 'on' : ''}
          aria-hidden={n !== index}
        />
      ))}
      <div className="showcase-dots">
        {slides.map((s, n) => (
          <button
            key={s[0]}
            type="button"
            aria-label={`Afficher l’aperçu ${n + 1} sur ${slides.length}`}
            aria-current={n === index}
            onClick={() => setIndex(n)}
          />
        ))}
      </div>
    </div>
  );
}
