import Header from '../../../components/Header';
import Footer from '../../../components/Footer';
import AuthForm from '../../../components/AuthForm';

export const metadata = { title: 'Créer un compte — FIPOSWEB Comptabilité' };

export default function SignupPage() {
  return (
    <>
      <Header />
      <main className="software-shell">
        <div className="wrap section">
          <AuthForm mode="signup" base="/comptabilite" product="Comptabilité" />
        </div>
      </main>
      <Footer />
    </>
  );
}
