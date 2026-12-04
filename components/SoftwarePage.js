import Header from './Header';
import Footer from './Footer';
import CashRegister from "./CashRegister";
import Accounting from "./Accounting";

export default function SoftwarePage({ kind, title, intro }) {
  return (
    <>
      <a className="skip" href="#logiciel">Aller au logiciel</a>
      <Header />
      <main id="logiciel" className="software-shell">
        <div className="wrap section">
          <a className="software-back" href="/#solutions">← Toutes les solutions</a>
          <p className="eyebrow">FIPOSWEB · Logiciel de gestion</p>
          <h1>{title}</h1>
          <p className="lead">{intro}</p>
          {kind === "caisse" && (
            <div className="sw-visuals">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/caisse-2.webp" width="2752" height="1536" alt="Interface FIPOSWEB Caisse : plan de salle, menu et ticket en cours" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/caisse-3.webp" width="2752" height="1536" alt="Écran de caisse et écran cuisine reliés pour suivre les commandes" />
            </div>
          )}
          {kind === "caisse" ? <CashRegister /> : <Accounting />}
        </div>
      </main>
      <Footer />
    </>
  );
}
