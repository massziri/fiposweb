import LegalPage from '../../components/LegalPage';

export const metadata = {
  alternates: { canonical: 'https://fiposweb.vercel.app/confidentialite' },
  title: 'Politique de confidentialité — FIPOSWEB',
  description: 'Quelles données FIPOSWEB traite, pourquoi, combien de temps, et comment exercer vos droits.',
};

export default function Page() {
  return (
    <LegalPage
      eyebrow="Données personnelles"
      title="Politique de confidentialité"
      intro="Cette politique décrit les traitements réalisés par les logiciels et le site FIPOSWEB, dans une logique de minimisation : nous ne collectons que ce qui est nécessaire au service."
      updated="6 décembre 2026"
    >
      <h2>1. Responsable du traitement</h2>
      <p>
        FIPOSWEB, éditeur du site fiposweb.vercel.app, est responsable des traitements décrits ci-dessous.
        Contact : formulaire de contact du site. <span className="legal-todo">Identité juridique complète à compléter (voir mentions légales).</span>
      </p>

      <h2>2. Données traitées</h2>
      <ul>
        <li><strong>Compte utilisateur</strong> : adresse e-mail, mot de passe stocké sous forme de hachage bcrypt, rôle (manager, cuisine, téléprospecteur, gérant, admin), produit souscrit, date de création, date d’expiration de licence.</li>
        <li><strong>Sécurité</strong> : adresse IP et date de dernière connexion, jeton de réinitialisation de mot de passe (haché, valable 1 heure).</li>
        <li><strong>Données métier saisies par le client</strong> : produits et stocks, tickets et ventes, tables, factures, écritures comptables, justificatifs photographiés, prospects et comptes rendus d’appels.</li>
        <li><strong>Formulaire de contact</strong> : nom, adresse e-mail, contenu du message.</li>
        <li><strong>Cookies</strong> : cookie de session strictement nécessaire ; mesure d’audience uniquement après consentement.</li>
      </ul>

      <h2>3. Finalités et bases légales</h2>
      <ul>
        <li>Fournir les logiciels et gérer les licences — exécution du contrat.</li>
        <li>Authentifier les utilisateurs et sécuriser les accès — intérêt légitime (sécurité).</li>
        <li>Répondre aux demandes du formulaire — consentement / intérêt légitime.</li>
        <li>Mesure d’audience facultative — consentement, retirable à tout moment.</li>
      </ul>

      <h2>4. Destinataires et sous-traitants</h2>
      <ul>
        <li><strong>Vercel Inc.</strong> (États-Unis) — hébergement et diffusion du site.</li>
        <li><strong>Sanity.io</strong> — base de données des logiciels (jeu de données privé, accès par jeton serveur).</li>
        <li><strong>Resend</strong> (États-Unis) — envoi des e-mails transactionnels (réinitialisation, contact).</li>
      </ul>
      <p>
        Les données ne sont ni vendues, ni louées, ni cédées à des fins publicitaires. Les transferts hors
        de l’Union européenne s’appuient sur les clauses contractuelles types des prestataires.
      </p>

      <h2>5. Durées de conservation</h2>
      <ul>
        <li>Compte et licence : pendant la durée de la relation contractuelle, puis 12 mois.</li>
        <li>Jetons de réinitialisation : 1 heure.</li>
        <li>Messages du formulaire de contact : 24 mois.</li>
        <li>Documents comptables : 10 ans à compter de la clôture de l’exercice.</li>
        <li>Journaux techniques : 12 mois maximum.</li>
      </ul>

      <h2>6. Vos droits</h2>
      <p>
        Vous disposez d’un droit d’accès, de rectification, d’effacement, de limitation, d’opposition et de
        portabilité, ainsi que du droit de retirer votre consentement. Ces droits s’exercent via le
        formulaire de contact ; une réponse est apportée sous 30 jours. Vous pouvez également saisir
        l’autorité de contrôle compétente (au Maroc la CNDP — loi 09-08 ; dans l’Union européenne la CNIL).
      </p>

      <h2>7. Sécurité</h2>
      <ul>
        <li>Mots de passe hachés (bcrypt), sessions signées HMAC-SHA256, cookie HttpOnly, Secure, SameSite=Strict.</li>
        <li>Clés d’API stockées uniquement en variables d’environnement serveur, jamais dans le code client.</li>
        <li>Contrôles d’accès décidés côté serveur : un compte Caisse ne peut pas ouvrir la Comptabilité, et inversement ; un compte Cuisine n’accède qu’à la tab cuisine.</li>
        <li>Requêtes sensibles protégées par vérification d’origine et de type de contenu.</li>
      </ul>

      <h2>8. Mineurs</h2>
      <p>Les logiciels sont destinés à des professionnels ; ils ne s’adressent pas aux mineurs.</p>

      <h2>9. Modifications</h2>
      <p>
        Cette politique peut être mise à jour. La date de dernière mise à jour figure en tête de page ;
        les changements substantiels sont signalés par e-mail aux titulaires de licence.
      </p>
    </LegalPage>
  );
}
