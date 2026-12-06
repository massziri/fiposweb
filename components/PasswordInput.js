'use client';
import { useState, forwardRef } from 'react';

/* Champ mot de passe avec bascule afficher/masquer (icône œil accessible). */
const PasswordInput = forwardRef(function PasswordInput({ name, autoComplete = 'current-password', ...rest }, ref) {
  const [show, setShow] = useState(false);
  return (
    <span className="pw-wrap">
      <input ref={ref} type={show ? 'text' : 'password'} name={name} autoComplete={autoComplete} {...rest} />
      <button
        type="button"
        className="pw-eye"
        aria-label={show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
        aria-pressed={show}
        onClick={() => setShow((v) => !v)}
      >
        {show ? (
          /* œil barré */
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
            <line x1="1" y1="1" x2="23" y2="23" />
          </svg>
        ) : (
          /* œil */
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        )}
      </button>
    </span>
  );
});

export default PasswordInput;
