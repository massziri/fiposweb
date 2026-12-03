import Header from '../../../components/Header';
import Footer from '../../../components/Footer';
import AuthForm from '../../../components/AuthForm';

export const metadata = { title: 'Créer un compte — FIPOSWEB' };

export default function SignupPage() {
  return (
    <>
      <Header />
      <main className="software-shell">
        <div className="wrap section">
          <AuthForm mode="signup" base="/caisse" product="Caisse" />
        </div>
      </main>
      <Footer />
    </>
  );
}
