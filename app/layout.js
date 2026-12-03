import './globals.css';

export const metadata = {
  title: 'FIPOSWEB — Sites web et logiciels de gestion',
  description:
    'FIPOSWEB conçoit des sites web et des solutions numériques pour la gestion, la comptabilité et le développement de votre entreprise.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
