export default function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-row">
        <a className="brand" href="/#accueil" aria-label="FIPOSWEB — Retour à l’accueil">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/euro-dore.jpg" alt="" loading="lazy" />
          <span>
            <strong>
              FIPOS<span className="accent">WEB</span>
            </strong>
            <small>TECHNOLOGY. BUSINESS. FINANCE.</small>
          </span>
        </a>
        <span>© {new Date().getFullYear()} FIPOSWEB.</span>
        <a href="/#accueil">Retour en haut ↑</a>
      </div>
    </footer>
  );
}
