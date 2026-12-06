import LegalPage from '../../components/LegalPage';

export const metadata = {
  alternates: { canonical: 'https://fiposweb.vercel.app/mentions-legales' },
  title: 'Mentions légales — FIPOSWEB',
  description: 'Éditeur, hébergeur et informations légales du site fiposweb.vercel.app.',
};

export default function Page() {
  return (
    <LegalPage
      eyebrow="Informations légales"
      title="Mentions légales"
      intro="Conformément aux dispositions applicables en matière de communication en ligne, voici l’identité de l’éditeur du site et les conditions de son hébergement."
      updated="6 décembre 2026"
    >
      <h2>Éditeur du site</h2>
      <ul>
        <li><strong>Dénomination</strong> : FIPOSWEB</li>
        <li><strong>Forme juridique</strong> : <span className="legal-todo">à compléter (SARL, SARL AU, auto-entrepreneur…)</span></li>
        <li><strong>Capital social</strong> : <span className="legal-todo">à compléter</span></li>
        <li><strong>Siège social</strong> : <span className="legal-todo">adresse à compléter</span></li>
        <li><strong>Identifiant légal (ICE / SIREN)</strong> : <span className="legal-todo">numéro à compléter</span></li>
        <li><strong>Registre du commerce</strong> : <span className="legal-todo">numéro RC à compléter</span></li>
        <li><strong>Contact</strong> : formulaire de contact du site (aucune adresse e-mail n’est publiée en clair)</li>
      </ul>

      <h2>Directeur de la publication</h2>
      <p>Le représentant légal de FIPOSWEB, joignable via le formulaire de contact du site.</p>

      <h2>Hébergement</h2>
      <ul>
        <li><strong>Hébergeur</strong> : Vercel Inc.</li>
        <li><strong>Adresse</strong> : 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis</li>
        <li><strong>Site</strong> : <a href="https://vercel.com" target="_blank" rel="noreferrer noopener">vercel.com</a></li>
      </ul>

      <h2>Base de données et prestataires techniques</h2>
      <p>
        Les données des logiciels sont hébergées chez Sanity (Sanity.io, Norvège) et les e-mails
        transactionnels sont acheminés par Resend (États-Unis). Les prestations sont encadrées par des
        engagements de confidentialité et de traitement des données.
      </p>

      <h2>Propriété intellectuelle</h2>
      <p>
        L’ensemble des contenus du site (textes, interfaces, visuels, code, marques et logos FIPOSWEB) est
        protégé. Toute reproduction ou réutilisation, totale ou partielle, sans autorisation écrite est
        interdite.
      </p>

      <h2>Responsabilité</h2>
      <p>
        FIPOSWEB s’efforce d’assurer l’exactitude des informations publiées mais ne saurait être tenue
        responsable des erreurs, omissions ou indisponibilités du service. Les résultats présentés dans les
        logiciels (caisse, comptabilité, prospection) dépendent des données saisies par l’utilisateur et
        n’ont pas valeur de conseil fiscal, comptable ou juridique.
      </p>

      <h2>Signalement</h2>
      <p>
        Tout contenu illicite ou dysfonctionnement peut être signalé via le formulaire de contact ; nous
        répondons dans les meilleurs délais.
      </p>

      <h2>Documents associés</h2>
      <ul>
        <li><a href="/confidentialite">Politique de confidentialité</a></li>
        <li><a href="/cgv">Conditions générales de vente</a></li>
        <li><a href="/cookies">Gestion des cookies</a></li>
      </ul>
    </LegalPage>
  );
}
