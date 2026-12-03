const items = [
  ['/images/pos.webp', 'Terminal de caisse tactile', 'Logiciels de caisse', 'Encaissement et suivi des ventes pour les restaurants et les commerces.', null],
  ['/images/fin.webp', 'Calculatrice et documents financiers', 'Logiciels de comptabilité', 'Des outils pour organiser vos données comptables et faciliter le suivi financier.', 'comptabilite'],
  ['/images/gest.webp', 'Écran de tableaux de bord', 'Solutions de gestion', 'Tableaux de bord et automatisation pour piloter votre activité au quotidien.', 'gestion'],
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
          Encaissez vos ventes, suivez vos finances et automatisez les tâches répétitives.
        </p>
      </div>
      <div className="grid">
        {items.map(([src, alt, title, text, id]) => (
          <article className="card" id={id ?? undefined} key={title} style={id ? { scrollMarginTop: '92px' } : undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={alt} loading="lazy" />
            <div className="card-body">
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
