import Icon from './Icon';

const domains = [
  ['code', 'TECHNOLOGY', 'Sites et applications web sur mesure', '#services'],
  ['building', 'BUSINESS', 'Outils de gestion et d’automatisation', '#gestion'],
  ['trend', 'FINANCE', 'Outils de suivi financier et comptable', '#comptabilite'],
];

export default function Expertise() {
  return (
    <section className="wrap expertise" aria-labelledby="expertise">
      <h2 className="eyebrow" id="expertise">
        Nos domaines d’expertise
      </h2>
      <div className="grid">
        {domains.map(([icon, title, text, href]) => (
          <a className="tile" href={href} key={title}>
            <Icon name={icon} />
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
            <span className="arrow" aria-hidden="true">
              →
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
