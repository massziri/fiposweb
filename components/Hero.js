export default function Hero() {
  return (
    <section className="hero" id="accueil" aria-labelledby="titre">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="hero-art" src="/images/hero-hd.webp" alt="" fetchPriority="high" />
      <div className="wrap hero-content">
        <p className="eyebrow">Sites web et logiciels de gestion</p>
        <h1 id="titre">
          Construisons ensemble votre <span className="accent">avenir numérique.</span>
        </h1>
        <p className="lead">
          FIPOSWEB conçoit des sites web et des logiciels qui simplifient la gestion de votre
          entreprise, des ventes au suivi comptable.
        </p>
        <div className="actions">
          <a className="btn" href="#solutions">
            Découvrir nos solutions <span aria-hidden="true">→</span>
          </a>
          <a className="btn outline" href="#contact">
            Parler de votre projet
          </a>
        </div>
      </div>
    </section>
  );
}
