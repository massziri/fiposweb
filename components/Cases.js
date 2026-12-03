const cases = [
  ['/images/c1-hd.webp', 'Site de restaurant'],
  ['/images/c2-hd.webp', 'Site de logistique'],
  ['/images/c3-hd.webp', 'Site d’entreprise'],
  ['/images/c4-hd.webp', 'Logiciel de gestion'],
];

export default function Cases() {
  return (
    <section className="wrap section" id="exemples" aria-labelledby="exemples-titre">
      <div className="section-head">
        <p className="eyebrow">Galerie</p>
        <h2 id="exemples-titre">Exemples de projets</h2>
        <p className="lead">
          Quatre exemples de sites et de logiciels que nous pouvons concevoir. Les photos sont illustratives.
        </p>
      </div>
      <div className="cases">
        {cases.map(([src, title]) => (
          <article className="case" key={src}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" loading="lazy" />
            <h3>{title}</h3>
          </article>
        ))}
      </div>
    </section>
  );
}
