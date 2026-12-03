import Header from './Header';
import Footer from './Footer';
import SoftwareDemo from './SoftwareDemo';
import Operations from './Operations';

export default function SoftwarePage({ kind, title, intro }) {
  return <>
    <a className="skip" href="#logiciel">Aller au logiciel</a>
    <Header />
    <main id="logiciel" className="software-shell">
      <div className="wrap section">
        <a className="software-back" href="/#solutions">← Toutes les solutions</a>
        <p className="eyebrow">FIPOSWEB · Logiciel de gestion</p>
        <h1>{title}</h1>
        <p className="lead">{intro}</p>
        <Operations kind={kind} />
        <h2 style={{marginTop:"2rem"}}>Essayer la démonstration</h2>
        <p className="demo-notice">Données fictives uniquement. Ne saisissez aucune donnée client ni information confidentielle. Les modifications ne sont pas enregistrées.</p>
        <SoftwareDemo kind={kind} />
      </div>
    </main>
    <Footer />
  </>;
}
