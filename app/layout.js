import './globals.css';
import CookieConsent from '../components/CookieConsent';

export const metadata = {
  verification: { google: 'bZRob7oC4HuDDX16T-2OyENtCfg1i08LfZqFKHl8d9o' },
  title: 'FIPOSWEB — Sites web et logiciels de gestion',
  description:
    'FIPOSWEB conçoit des sites web et des solutions numériques pour la gestion, la comptabilité et le développement de votre entreprise.',
  robots: { index: true, follow: true },
  openGraph: {
    title: 'FIPOSWEB — Sites web et logiciels de gestion',
    description:
      'Caisse, comptabilité et prospection B2B : des logiciels en ligne pensés pour les commerces et les agences.',
    url: 'https://fiposweb.vercel.app',
    siteName: 'FIPOSWEB',
    locale: 'fr_FR',
    type: 'website',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <head>
        <meta name="google-site-verification" content="bZRob7oC4HuDDX16T-2OyENtCfg1i08LfZqFKHl8d9o" />
        <link rel="canonical" href="https://fiposweb.vercel.app" />
      </head>
      <body>
        {children}
        <CookieConsent />
      </body>
    </html>
  );
}
