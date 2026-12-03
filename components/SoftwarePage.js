import Header from './Header';
import Footer from './Footer';
import Operations from './Operations';
import CashRegister from "./CashRegister";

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
          {kind === "caisse" ? <CashRegister /> : <Operations kind={kind} />}
        </div>
      </main>
      <Footer />
    </>
  );
}
