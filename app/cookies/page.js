import LegalPage from '../../components/LegalPage';
import CookieSettings from '../../components/CookieSettings';

export const metadata = {
  alternates: { canonical: 'https://fiposweb.vercel.app/cookies' },
  title: 'Cookies et consentement — FIPOSWEB',
  description: 'Cookies utilisés par FIPOSWEB, leur durée et la façon de modifier votre consentement.',
};

export default function Page() {
  return (
    <LegalPage
      eyebrow="Traceurs"
      title="Cookies et consentement"
      intro="Les logiciels FIPOSWEB fonctionnent avec un minimum de traceurs. Aucun cookie de mesure d’audience ou publicitaire n’est posé avant votre accord explicite."
      updated="6 décembre 2026"
    >
      <h2>Cookies strictement nécessaires (toujours actifs)</h2>
      <ul>
        <li><strong>fiposweb_session</strong> — session des logiciels Caisse / Comptabilité. Durée : 7 jours. HttpOnly, Secure, SameSite=Strict. Finalité : maintenir l’utilisateur connecté.</li>
        <li><strong>leadpulse_session</strong> — session de l’espace LeadPulse MA. Durée : 7 jours. Mêmes protections.</li>
      </ul>
      <p>Ces traceurs sont indispensables : les refuser reviendrait à ne plus pouvoir se connecter.</p>

      <h2>Mesure d’audience (soumise à consentement)</h2>
      <p>
        Si un identifiant de mesure est configuré, le script correspondant n’est chargé qu’après un clic sur
        « Accepter ». Refuser ou ne pas se prononcer laisse le site sans mesure d’audience. Le choix est
        conservé 6 mois dans votre navigateur, puis redemandé.
      </p>

      <h2>Comment modifier votre choix</h2>
      <p>
        Utilisez le bouton ci-dessous pour effacer votre choix actuel : le bandeau réapparaîtra et vous
        pourrez accepter ou refuser de nouveau.
      </p>
      <CookieSettings />

      <h2>Refuser au niveau du navigateur</h2>
      <p>
        Vous pouvez configurer votre navigateur pour bloquer les cookies tiers ou les supprimer après
        chaque session. Attention : le blocage des cookies de session empêche la connexion aux logiciels.
      </p>

      <h2>Plus d’informations</h2>
      <ul>
        <li><a href="/confidentialite">Politique de confidentialité</a></li>
        <li><a href="/mentions-legales">Mentions légales</a></li>
        <li><a href="/cgv">Conditions générales de vente</a></li>
      </ul>
    </LegalPage>
  );
}
