import Header from '../../../components/Header';
import Footer from '../../../components/Footer';
import { ResetForm } from '../../../components/AuthForm';

export const metadata = { title: 'Nouveau mot de passe — FIPOSWEB Comptabilité' };
export const dynamic = 'force-dynamic';

export default async function Page({ searchParams }) {
  const params = (await searchParams) || {};
  const token = typeof params.token === 'string' ? params.token : '';
  const email = typeof params.email === 'string' ? params.email : '';
  return (
    <>
      <Header />
      <main className="software-shell">
        <div className="wrap section">
          <ResetForm base="/comptabilite" product="Comptabilité" token={token} email={email} />
        </div>
      </main>
      <Footer />
    </>
  );
}
