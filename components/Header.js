'use client';

import { useEffect, useState } from 'react';

const links = [
  ['Accueil', '/#accueil'],
  ['Solutions', '/#solutions'],
  ['Services', '/#services'],
  ['Exemples', '/#exemples'],
  ['À propos', '/#a-propos'],
  ['Contact', '/#contact'],
];

export default function Header() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <header className="header">
      <div className="wrap bar">
        <a className="brand" href="/#accueil" aria-label="FIPOSWEB — Accueil">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/euro-dore.jpg" alt="" />
          <span>
            <strong>
              FIPOS<span className="accent">WEB</span>
            </strong>
            <small>TECHNOLOGY. BUSINESS. FINANCE.</small>
          </span>
        </a>
        <button
          className="toggle"
          type="button"
          aria-expanded={open}
          aria-controls="nav"
          onClick={() => setOpen(!open)}
        >
          Menu
        </button>
        <nav id="nav" className={open ? 'nav open' : 'nav'} aria-label="Navigation principale">
          {links.map(([label, href]) => (
            <a key={href} href={href} onClick={() => setOpen(false)}>
              {label}
            </a>
          ))}
        </nav>
        <a className="btn" href="/#contact">
          Demander un devis <span aria-hidden="true">↗</span>
        </a>
      </div>
    </header>
  );
}