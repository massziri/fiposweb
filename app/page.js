import Header from '../components/Header';
import Hero from '../components/Hero';
import Expertise from '../components/Expertise';
import Solutions from '../components/Solutions';
import Services from '../components/Services';
import Cases from '../components/Cases';
import About from '../components/About';
import Contact from '../components/Contact';
import Footer from '../components/Footer';

export const metadata = { alternates: { canonical: "https://fiposweb.vercel.app/" } };

export default function Page() {
  return (
    <>
      <a className="skip" href="#contenu">Aller au contenu</a>
      <Header />
      <main id="contenu">
        <Hero />
        <Expertise />
        <Solutions />
        <Services />
        <Cases />
        <About />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
