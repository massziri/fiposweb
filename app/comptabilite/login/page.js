import Header from '../../../components/Header';
import Footer from '../../../components/Footer';
import AuthForm from '../../../components/AuthForm';

export const metadata = { title: 'Connexion — FIPOSWEB Comptabilité' };

export default function LoginPage() {
  return (
    <>
      <Header />
      <main className="software-shell">
        <div className="wrap section">
          <AuthForm mode="login" base="/comptabilite" product="Comptabilité" />
        </div>
      </main>
      <Footer />
    </>
  );
}
