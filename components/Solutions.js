const items = [
  ['/images/pos-hd.webp', 'Terminal de point de vente', 'FIPOSWEB Caisse', 'Créez un ticket depuis le plan de salle et simulez son encaissement.', 'caisse', '/caisse', 'Essayer FIPOSWEB Caisse', true],
  ['/images/fin-hd.webp', 'Calculatrice et documents financiers', 'FIPOSWEB Comptabilité', 'Essayez un journal fictif et suivez les ventes, les achats et le solde dans le tableau de bord.', 'comptabilite', '/comptabilite', 'Essayer FIPOSWEB Comptabilité', true],
  ['/images/gest-hd.webp', 'Poste de travail en entreprise', 'Solutions de gestion', 'Tableaux de bord et automatisation pour piloter votre activité au quotidien.', 'gestion', null, null, false],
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
          Essayez nos démonstrations interactives pour vos ventes et votre comptabilité, ou découvrez nos
          solutions de gestion sur mesure.
        </p>
      </div>
      <div className="grid">
        {items.map(([src, alt, title, text, id, href, label, online]) => (
          <article
            className={online ? 'card product' : 'card'}
            id={id ?? undefined}
            key={title}
            style={id ? { scrollMarginTop: '92px' } : undefined}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={alt} loading="lazy" />
            {online && <span className="badge">Démo interactive</span>}
            <div className="card-body">
              <h3>{title}</h3>
              <p>{text}</p>
              {href && (
                <a
                  className="btn product-link"
                  href={href}
                >
                  {label} <span aria-hidden="true">→</span>
                </a>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
