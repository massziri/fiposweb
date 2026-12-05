import Showcase from './Showcase';

const accSlides = [
  ['/images/acc-1.webp', 'Tableau de bord FIPOSWEB Comptabilité : factures, achats et créances'],
  ['/images/acc-2.webp', 'Import photo : une facture scannée est lue automatiquement (OCR) et préremplit les champs'],
  ['/images/acc-3.webp', 'Achats enregistrés automatiquement à partir des documents importés'],
];

const lpSlides = [
  ['/images/leadpulse-1.webp', 'Tableau de bord LeadPulse MA : appels du jour, joignabilité, leads qualifiés et performance par agent'],
  ['/images/leadpulse-2.webp', 'Poste agent LeadPulse MA : file d’appels, script dynamique, objections et qualification rapide'],
  ['/images/leadpulse-3.webp', 'Assistant IA LeadPulse MA : résumé structuré, score du lead et e-mail de confirmation de RDV'],
];

const items = [
  ['/images/caisse-1.webp', 'Terminal de paiement FIPOSWEB Caisse sur un comptoir', 'FIPOSWEB Caisse', 'Créez vos tickets, encaissez vos ventes et suivez-les dans votre journal.', 'caisse', '/caisse', 'Ouvrir FIPOSWEB Caisse', true],
  ['/images/fin-hd.webp', 'Calculatrice et documents financiers', 'FIPOSWEB Comptabilité', 'Enregistrez vos écritures et suivez vos ventes, vos achats et votre solde dans le tableau de bord.', 'comptabilite', '/comptabilite', 'Ouvrir FIPOSWEB Comptabilité', true],
  ['/images/gest-hd.webp', 'Poste de travail en entreprise', 'LeadPulse MA', 'Prospection B2B pour les centres d’appels : import de prospects français, script d’appel, qualification IA et livraison des leads qualifiés.', 'leadpulse', '/leadpulse', 'Ouvrir LeadPulse MA', true],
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
          Caisse, comptabilité et prospection B2B : trois logiciels en ligne, un seul compte pour piloter votre activité.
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
            {id === 'caisse' ? <Showcase /> : id === 'comptabilite' ? <Showcase slides={accSlides} label="Aperçus du logiciel FIPOSWEB Comptabilité" /> : id === 'leadpulse' ? <Showcase slides={lpSlides} label="Aperçus du logiciel LeadPulse MA" /> : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={src} alt={alt} loading="lazy" />
            )}
            {online && <span className="badge">En ligne</span>}
            <div className="card-body">
              <h3>{title}</h3>
              <p>{text}</p>
              {href && (
                <a className="btn product-link" href={href}>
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
