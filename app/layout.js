import './globals.css';
import CookieConsent from '../components/CookieConsent';

export const metadata = {
  verification: { google: 'Ph0Z3h58PyJX6TsSsX7ndYgSjTBALk7o57We4f84ghk' },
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
        <link rel="canonical" href="https://fiposweb.vercel.app" />
      </head>
      <body>
        {children}
        <CookieConsent />
      </body>
    </html>
  );
}
