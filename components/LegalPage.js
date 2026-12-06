import Header from './Header';
import Footer from './Footer';

export default function LegalPage({ eyebrow, title, intro, updated, children }) {
  return (
    <>
      <Header />
      <main className="software-shell">
        <div className="wrap section legal">
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          {intro && <p className="legal-intro">{intro}</p>}
          <p className="legal-meta">Dernière mise à jour : {updated}</p>
          <div className="legal-body">{children}</div>
          <p className="legal-meta">
            Une question sur ce document ? <a href="/#contact">Écrivez-nous via le formulaire de contact</a>.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
