'use client';

const KEY = 'fiposweb-consent-v1';

export default function CookieSettings() {
  function reset() {
    try {
      window.localStorage.removeItem(KEY);
    } catch {
      /* stockage indisponible */
    }
    window.location.reload();
  }
  return (
    <p>
      <button type="button" className="btn" onClick={reset}>
        Modifier mon choix de cookies
      </button>
    </p>
  );
}
