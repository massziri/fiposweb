const points = [
  'Sites vitrines et boutiques en ligne',
  'Applications web et fonctionnalités personnalisées',
  'Refonte de sites existants',
  'Conseil et accompagnement',
];

export default function Services() {
  return (
    <section className="section service" id="services" aria-labelledby="services-titre">
      <div className="wrap split">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/web.webp"
          alt="Exemple d’un site affiché sur ordinateur, tablette et téléphone"
          loading="lazy"
        />
        <div>
          <p className="eyebrow">Nos services</p>
          <h2 id="services-titre">
            Développement web <span className="accent">sur mesure.</span>
          </h2>
          <p className="lead">
            Du site vitrine à l’application métier, nous adaptons la solution à vos objectifs et à
            vos usages.
          </p>
          <ul className="checks">
            {points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <a href="#contact" className="btn">
            Discuter de votre projet <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </section>
  );
}
