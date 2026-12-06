import Header from '../../../components/Header';
import Footer from '../../../components/Footer';
import { ForgotForm } from '../../../components/AuthForm';

export const metadata = { title: 'Mot de passe oublié — FIPOSWEB Comptabilité' };

export default function Page() {
  return (
    <>
      <Header />
      <main className="software-shell">
        <div className="wrap section">
          <ForgotForm base="/comptabilite" product="Comptabilité" />
        </div>
      </main>
      <Footer />
    </>
  );
}
