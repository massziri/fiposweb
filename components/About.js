import Icon from './Icon';

const benefits = [
  ['layers', 'Sites et logiciels intégrés'],
  ['check', 'Développement sur mesure'],
  ['bolt', 'Performance et simplicité'],
  ['support', 'Accompagnement à chaque étape'],
];

export default function About() {
  return (
    <section className="section about" id="a-propos" aria-labelledby="about-titre">
      <div className="wrap split">
        <div>
          <p className="eyebrow">Notre approche</p>
          <h2 id="about-titre">
            Pourquoi <span className="accent">FIPOSWEB</span> ?
          </h2>
          <p className="lead">
            Un même interlocuteur pour votre site web et vos logiciels de gestion, de la définition
            du besoin à la mise en ligne.
          </p>
        </div>
        <div className="benefits">
          {benefits.map(([icon, text]) => (
            <div className="benefit" key={icon}>
              <Icon name={icon} size={25} strokeWidth={1.7} />
              {text}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
