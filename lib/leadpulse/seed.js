/* Données de démonstration LeadPulse MA — génération déterministe (aucun aléa). */

export const AGENT_SEED = [
  { id: 'lp-u-1', name: 'Karim El Amrani', role: 'manager', city: 'Casablanca' },
  { id: 'lp-u-2', name: 'Salma Benali', role: 'agent', city: 'Rabat' },
  { id: 'lp-u-3', name: 'Youssef Chraibi', role: 'agent', city: 'Marrakech' },
  { id: 'lp-u-4', name: 'Imane Tazi', role: 'agent', city: 'Casablanca' },
];

const COMPANIES = [
  ['BâtiPro Rénovation', 'Lyon', 'BTP / Rénovation'], ['Isolatop', 'Nantes', 'Rénovation énergétique'],
  ['Solaris Énergie', 'Bordeaux', 'Photovoltaïque'], ['Thermo Habitat', 'Lille', 'Isolation thermique'],
  ['Groupe Alveris', 'Paris', 'Services B2B'], ['Nex RH Conseil', 'Toulouse', 'Logiciel RH'],
  ['Cegid Partners Sud', 'Marseille', 'Logiciel RH'], ['Logistack', 'Strasbourg', 'Logistique'],
  ['Médicis Santé', 'Rennes', 'Santé / cliniques'], ['Cabinet Ferrand', 'Paris', 'Expertise comptable'],
  ['Atelier Bois & Co', 'Angers', 'Menuiserie'], ['Verdi Paysage', 'Montpellier', 'Espaces verts'],
  ['ClearCall Solutions', 'Nice', 'Télécom B2B'], ['Assur\'Pro Ouest', 'Brest', 'Assurance'],
  ['Immobilier Horizon', 'Aix-en-Provence', 'Immobilier'], ['Green Fleet', 'Le Mans', 'Flotte automobile'],
  ['Papeterie Lyonnaise', 'Lyon', 'Fournitures'], ['Studio Pixeline', 'Bordeaux', 'Web / digital'],
  ['Fromagerie du Val', 'Orléans', 'Agroalimentaire'], ['Transcom France', 'Rouen', 'Transport'],
  ['Clinique des Cèdres', 'Grenoble', 'Santé'], ['Elec\'Sud', 'Toulon', 'Électricité'],
  ['Groupe Valmont', 'Dijon', 'Industrie'], ['Optic 2000 Réseau', 'Tours', 'Optique'],
  ['Cartonnage Dupuis', 'Amiens', 'Emballage'], ['Hôtel Le Céleste', 'Annecy', 'Hôtellerie'],
  ['AutoPièces Express', 'Reims', 'Automobile'], ['Formation Plus', 'Nancy', 'Formation pro'],
  ['Bureau Store', 'Clermont-Ferrand', 'Mobilier de bureau'], ['SécuriSite', 'Metz', 'Sécurité privée'],
  ['Agro Semences Sud', 'Perpignan', 'Agroalimentaire'], ['Textile Armor', 'Quimper', 'Textile'],
  ['Cars Bretagne', 'Vannes', 'Transport de personnes'], ['BioMarché Coop', 'Caen', 'Grande distribution'],
];

const POSITIONS = ['Directeur général', 'Gérant', 'Responsable achats', 'DAF', 'Directeur commercial', 'Responsable RH', 'Directeur technique', 'Office manager'];
const SECTEURS = ['BTP', 'Services', 'Industrie', 'Santé', 'Immobilier', 'Transport', 'Commerce', 'Agroalimentaire'];

export const OBJECTIONS = {
  mail: {
    label: '« Envoyez-moi un mail »',
    reply: 'Bien sûr, je vous prépare une synthèse d’une page. Pour qu’elle soit vraiment utile : sur quoi voulez-vous que je concentre le comparatif — le délai de mise en œuvre ou le budget annuel ? Je vous l’envoie avant 17 h et je vous rappelle jeudi à 10 h pour en parler 5 minutes.',
  },
  temps: {
    label: '« Je n’ai pas le temps »',
    reply: 'Je comprends, je suis bref : deux questions et je vous laisse. Est-ce que votre process actuel vous fait perdre du temps sur la relance des devis ? … Dans ce cas, 12 minutes suffisent pour voir si ça vaut le coup. Mardi 9 h 30 ou mercredi 14 h ?',
  },
  prestataire: {
    label: '« On a déjà un prestataire »',
    reply: 'Très bien, c’est bon signe : vous avez déjà un cadre. La plupart de nos clients étaient dans ce cas. L’idée n’est pas de remplacer, mais de comparer sur un point précis : le coût réel par dossier traité. Puis-je vous envoyer ce calcul, sans engagement ?',
  },
  rappeler: {
    label: '« Rappelez plus tard »',
    reply: 'Avec plaisir. Pour ne pas vous déranger deux fois : plutôt après vos vacances ou dès la reprise budgétaire ? Je note le créneau et je vous envoie une invitation d’agenda, comme ça vous le voyez dans votre planning.',
  },
  prix: {
    label: '« C’est trop cher »',
    reply: 'Je note. Le budget est un vrai sujet, donc parlons retour : nos clients constatent en moyenne 18 % de temps administratif en moins. Si je vous montre le calcul sur votre volume, vous pourrez juger du rapport coût/bénéfice, sans engagement.',
  },
  decision: {
    label: '« Ce n’est pas moi qui décide »',
    reply: 'Merci de me le dire. Qui porte le sujet en interne ? Si vous me donnez son nom et son rôle, je prépare une note de deux lignes pour lui, et je vous mets en copie — vous gardez la main sur le dossier.',
  },
};

export const SCRIPTS = {
  ouverture: [
    'Bonjour {contact}, Karim El Amrani de LeadPulse, je vous appelle pour {company}. Vous avez deux minutes ?',
    'Je vous appelle parce que nous accompagnons des sociétés comme la vôtre sur {angle}. C’est un sujet chez vous en ce moment ?',
    'Avant de continuer : c’est bien vous qui suivez ce dossier, ou je dois passer par un collègue ?',
  ],
  decouverte: [
    'Comment traitez-vous ce sujet aujourd’hui, concrètement ?',
    'Combien de dossiers par mois cela représente-t-il ?',
    'Qu’est-ce qui vous coûte le plus de temps dans le process actuel ?',
    'Qu’est-ce qui vous ferait dire, dans six mois, que le sujet est réglé ?',
  ],
  closing: [
    'Si je vous propose un créneau de 30 minutes avec un expert, mardi 9 h 30 ou mercredi 14 h ?',
    'Je vous envoie l’invitation avec l’ordre du jour. Vous confirmez à réception ?',
  ],
};

export const CAMPAIGNS = [
  {
    id: 'lp-c-1',
    name: 'Campagne Rénovation Énergétique France',
    client: 'Isolatop France',
    clientEmail: 'achats@isolatop.fr',
    sector: 'Rénovation énergétique',
    angle: 'la rénovation énergétique et les aides 2026',
    goal: 180,
    status: 'active',
    createdAt: '2026-10-02',
    agents: ['lp-u-2', 'lp-u-3', 'lp-u-4'],
  },
  {
    id: 'lp-c-2',
    name: 'Campagne Logiciel RH B2B',
    client: 'Nex RH Conseil',
    clientEmail: 'contact@nexrh.fr',
    sector: 'Logiciel RH',
    angle: 'la digitalisation de la gestion des temps et congés',
    goal: 120,
    status: 'active',
    createdAt: '2026-10-20',
    agents: ['lp-u-2', 'lp-u-4'],
  },
  {
    id: 'lp-c-3',
    name: 'Campagne Flotte Automobile — Green Fleet',
    client: 'Green Fleet',
    clientEmail: 'flottes@greenfleet.fr',
    sector: 'Flotte automobile',
    angle: 'l’électrification des flottes utilitaires',
    goal: 90,
    status: 'active',
    createdAt: '2026-11-05',
    agents: ['lp-u-3'],
  },
  {
    id: 'lp-c-4',
    name: 'Campagne Expertise Comptable — Cabinet Ferrand',
    client: 'Cabinet Ferrand',
    clientEmail: 'dossiers@ferrand.fr',
    sector: 'Expertise comptable',
    angle: 'la dématérialisation des pièces comptables',
    goal: 60,
    status: 'paused',
    createdAt: '2026-09-14',
    agents: ['lp-u-4'],
  },
];

const OUTCOMES = ['rdv', 'rappel', 'barrage', 'refus', 'faux', 'rdv', 'rappel', 'rdv'];
const SCORES = ['chaud', 'tiede', 'froid'];

const pad = (n, size = 2) => String(n).padStart(size, '0');
const isoDay = (offset) => {
  const d = new Date(Date.UTC(2026, 11, 5));
  d.setUTCDate(d.getUTCDate() - offset);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
};

function siret(i) {
  const base = `8${pad(12 + (i % 80), 2)}${pad((i * 37) % 1000, 3)}${pad((i * 91) % 1000, 3)}${pad((i * 13) % 10000, 4)}`;
  return base.slice(0, 9) + base.slice(9).padEnd(5, '0').slice(0, 5);
}

const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]+/g, '').slice(0, 12);

export function buildSeed() {
  const prospects = [];
  const calls = [];
  let n = 0;
  CAMPAIGNS.forEach((camp, ci) => {
    const count = camp.id === 'lp-c-1' ? 34 : camp.id === 'lp-c-2' ? 26 : camp.id === 'lp-c-3' ? 18 : 12;
    for (let i = 0; i < count; i += 1) {
      n += 1;
      const [company, city, sector] = COMPANIES[(ci * 11 + i) % COMPANIES.length];
      const contactFirst = ['Julien', 'Sophie', 'Marc', 'Nathalie', 'Thomas', 'Claire', 'Pascal', 'Élodie', 'Vincent', 'Sandrine', 'Olivier', 'Céline'][(i + ci) % 12];
      const contactLast = ['Lefevre', 'Moreau', 'David', 'Rousseau', 'Girard', 'Bernard', 'Petit', 'Roux', 'Fournier', 'Lambert', 'Mercier', 'Blanc'][(i * 3 + ci) % 12];
      const contact = `${contactFirst} ${contactLast}`;
      const agentId = camp.agents[i % camp.agents.length];
      const called = (i + ci) % 4 !== 0;
      const outcome = OUTCOMES[(i * 5 + ci) % OUTCOMES.length];
      const daysAgo = (i % 13) + (ci % 2);
      const id = `lp-p-${n}`;
      const stage = !called ? 'nouveau'
        : outcome === 'rdv' ? 'qualifie'
          : outcome === 'rappel' ? 'a_rappeler'
            : outcome === 'barrage' ? 'barrage'
              : outcome === 'refus' ? 'perdu' : 'faux';
      const score = stage === 'qualifie' ? 'chaud' : stage === 'a_rappeler' ? 'tiede' : stage === 'nouveau' ? null : 'froid';
      const p = {
        id,
        campaignId: camp.id,
        company,
        siret: siret(n),
        contact,
        position: POSITIONS[(i + ci) % POSITIONS.length],
        phone: `+33 1 ${pad(40 + (i % 50), 2)} ${pad((i * 7) % 100)} ${pad((i * 17) % 100)} ${pad((i * 29) % 100)}`,
        email: `${contactFirst.toLowerCase().replace(/[^a-z]/g, '')}.${contactLast.toLowerCase()}@${slug(company)}.fr`,
        city,
        sector: SECTEURS[(i + ci) % SECTEURS.length],
        agentId,
        stage,
        score,
        attempts: called ? 1 + (i % 3) : 0,
        callbackAt: stage === 'a_rappeler' ? `${isoDay(daysAgo - 2)}T${pad(9 + (i % 8))}:${pad((i % 4) * 15)}` : null,
        lastCallAt: called ? `${isoDay(daysAgo)}T${pad(9 + (i % 8))}:${pad((i * 7) % 60)}` : null,
        createdAt: isoDay(14 + (ci * 3)),
        notes: '',
      };
      prospects.push(p);
      if (called) {
        calls.push({
          id: `lp-k-${calls.length + 1}`,
          prospectId: id,
          agentId,
          campaignId: camp.id,
          at: p.lastCallAt,
          durationSec: 45 + ((i * 53) % 380),
          outcome,
          score,
        });
      }
    }
  });
  return {
    version: 1,
    campaigns: CAMPAIGNS.map((c) => ({ ...c })),
    prospects,
    calls,
    aiRuns: [],
    createdAt: new Date().toISOString(),
  };
}
