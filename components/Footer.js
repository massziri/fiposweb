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
        <nav className="footer-legal" aria-label="Informations légales">
          <a href="/mentions-legales">Mentions légales</a>
          <a href="/confidentialite">Confidentialité</a>
          <a href="/cgv">Conditions de vente</a>
          <a href="/cookies">Cookies</a>
        </nav>
        <span>© {new Date().getFullYear()} FIPOSWEB.</span>
        <a href="/#accueil">Retour en haut ↑</a>
      </div>
    </footer>
  );
}
