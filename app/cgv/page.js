import LegalPage from '../../components/LegalPage';

export const metadata = {
  alternates: { canonical: 'https://fiposweb.vercel.app/cgv' },
  title: 'Conditions générales de vente — FIPOSWEB',
  description: 'Licences, essai de 30 jours, tarifs, résiliation et garanties des logiciels FIPOSWEB.',
};

export default function Page() {
  return (
    <LegalPage
      eyebrow="Cadre contractuel"
      title="Conditions générales de vente"
      intro="Les présentes conditions encadrent la souscription aux licences des logiciels FIPOSWEB (Caisse, Comptabilité, LeadPulse MA) et les prestations de développement web associées."
      updated="6 décembre 2026"
    >
      <h2>Article 1 — Objet</h2>
      <p>
        FIPOSWEB fournit des logiciels en ligne (SaaS) accessibles par navigateur, ainsi que des prestations
        de création de sites web. Toute souscription implique l’acceptation sans réserve des présentes
        conditions.
      </p>

      <h2>Article 2 — Essai gratuit de 30 jours</h2>
      <p>
        Chaque nouveau compte bénéficie d’une période d’essai de <strong>30 jours</strong> à compter de sa
        création, sans engagement. À l’issue de cette période, l’accès est suspendu côté serveur jusqu’à
        l’activation d’une licence. Aucun moyen de paiement n’est demandé pendant l’essai et aucune
        reconduction automatique n’a lieu.
      </p>

      <h2>Article 3 — Licences et durées</h2>
      <ul>
        <li>La licence est nominative, rattachée à une adresse e-mail et à un produit.</li>
        <li>La durée est fixée à la commande (mensuelle, annuelle ou pluriannuelle) et peut être prolongée par FIPOSWEB.</li>
        <li>Le compte propriétaire de FIPOSWEB bénéficie d’un accès à vie, non cessible.</li>
        <li>Un compte Caisse ne donne pas accès à la Comptabilité, et réciproquement, sauf licence « both » explicite.</li>
      </ul>

      <h2>Article 4 — Prix et paiement</h2>
      <p>
        Les prix sont indiqués <span className="legal-todo">en dirhams (MAD) ou en euros, à préciser au devis</span>,
        hors taxes le cas échéant. Le paiement s’effectue à la commande, sauf conditions particulières
        mentionnées au devis. Tout retard peut entraîner la suspension du service après mise en demeure.
      </p>

      <h2>Article 5 — Accès au service</h2>
      <p>
        Le service est accessible 24 h/24, sous réserve des opérations de maintenance et des défaillances
        des prestataires d’hébergement. L’utilisateur est responsable de la confidentialité de ses
        identifiants et de l’exactitude des données saisies.
      </p>

      <h2>Article 6 — Obligations de l’utilisateur</h2>
      <ul>
        <li>Ne pas partager l’accès entre plusieurs entreprises non titulaires d’une licence.</li>
        <li>Ne pas tenter d’extraire, décompiler ou revendre le logiciel.</li>
        <li>Respecter la réglementation applicable aux données de ses propres clients (prospection : consentement, opposition, registres d’opposition).</li>
      </ul>

      <h2>Article 7 — Données du client</h2>
      <p>
        Les données métier restent la propriété du client. Il peut demander un export (CSV, rapports
        imprimables) pendant la durée de la licence. FIPOSWEB agit comme sous-traitant au sens de la
        protection des données et ne réutilise pas ces données à d’autres fins.
      </p>

      <h2>Article 8 — Rétractation et résiliation</h2>
      <p>
        S’agissant de services professionnels fournis immédiatement, le droit de rétractation ne s’applique
        pas aux licences activées. La résiliation prend effet à la fin de la période payée ; aucun
        remboursement au prorata n’est dû, sauf accord écrit.
      </p>

      <h2>Article 9 — Garanties et responsabilité</h2>
      <p>
        FIPOSWEB garantit un service conforme à sa documentation et corrige les anomalies signalées dans un
        délai raisonnable. Les résultats comptables et commerciaux dépendent des données saisies : les
        logiciels ne remplacent ni un expert-comptable, ni un conseil juridique. La responsabilité de
        FIPOSWEB est limitée au montant des redevances des 12 derniers mois.
      </p>

      <h2>Article 10 — Force majeure</h2>
      <p>
        Aucune partie ne peut être tenue responsable d’un manquement résultant d’un événement de force
        majeure au sens du droit applicable.
      </p>

      <h2>Article 11 — Droit applicable et litiges</h2>
      <p>
        Les présentes conditions sont soumises au <span className="legal-todo">droit marocain (à confirmer selon la juridiction de l’éditeur)</span>.
        En cas de litige, une solution amiable sera recherchée avant toute action ; à défaut, les tribunaux
        compétents du siège de FIPOSWEB seront saisis.
      </p>

      <h2>Documents associés</h2>
      <ul>
        <li><a href="/mentions-legales">Mentions légales</a></li>
        <li><a href="/confidentialite">Politique de confidentialité</a></li>
        <li><a href="/cookies">Gestion des cookies</a></li>
      </ul>
    </LegalPage>
  );
}
