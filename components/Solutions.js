const items = [
  ['/images/pos-hd.webp', 'Terminal de point de vente', 'Tylias Caisse', 'Ouvrez un ticket depuis le plan de salle et gérez vos commandes au point de vente.', 'caisse', 'https://caisse.tylias.com/', 'Ouvrir Tylias Caisse'],
  ['/images/fin-hd.webp', 'Personne utilisant une calculatrice et des documents de travail', 'Tylias Comptabilité', 'Retrouvez les factures, les écritures et les indicateurs financiers de votre société après connexion.', 'comptabilite', 'https://comptabilite.tylias.com/', 'Ouvrir Tylias Comptabilité'],
  ['/images/gest-hd.webp', 'Poste de travail en entreprise', 'Solutions de gestion', 'Tableaux de bord et automatisation pour piloter votre activité au quotidien.', 'gestion'],
];

export default function Solutions() {
  return (
    <section className="wrap section" id="solutions" aria-labelledby="solutions-titre">
      <div className="section-head">
        <p className="eyebrow">Solutions logicielles</p>
        <h2 id="solutions-titre">
          Des outils pour <span className="accent">gérer votre activité.</span>
        </h2>
        <p className="lead">
          Accédez aux logiciels Tylias pour vos ventes et votre comptabilité, ou découvrez nos solutions de gestion sur mesure.
        </p>
      </div>
      <div className="grid">
        {items.map(([src, alt, title, text, id, href, label]) => (
          <article className="card" id={id ?? undefined} key={title} style={id ? { scrollMarginTop: '92px' } : undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={alt} loading="lazy" />
            <div className="card-body">
              <h3>{title}</h3>
              <p>{text}</p>
              {href && (
                <a className="btn product-link" href={href} target="_blank" rel="noopener noreferrer" aria-label={`${label} (nouvel onglet)`}>
                  {label} <span aria-hidden="true">↗</span>
                </a>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
