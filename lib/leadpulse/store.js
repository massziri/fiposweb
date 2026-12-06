import { query, mutate } from '../operations';

const STATE_ID = 'fipos-leadpulse-state';
const SCRIPT_ID = 'fipos-leadpulse-script';

/* L'état LeadPulse est un document Sanity unique (workspace JSON).
   Aucune donnée de démonstration : l'espace démarre vide. */
export const emptyState = () => ({ version: 2, campaigns: [], prospects: [], calls: [], aiRuns: [] });

const recordId = (prefix, workspace) => {
  if (!/^(legacy|[a-f0-9-]{36})$/.test(workspace || '')) throw new Error('Invalid workspace');
  return workspace === 'legacy' ? prefix : `${prefix}-${workspace}`;
};
export async function loadState(workspace) {
  const id = recordId(STATE_ID, workspace);
  const { result } = await query(`*[_id=="${id}"][0]{data,_rev}`);
  return {...(result?.data || emptyState()), _stateRev:result?._rev};
}
export async function saveState(state, workspace) {
  const id = recordId(STATE_ID, workspace);
  const {_stateRev, ...data} = state;
  const updatedAt = new Date().toISOString();
  await mutate([_stateRev ? {patch:{id,ifRevisionID:_stateRev,set:{data,updatedAt}}} : {create:{_id:id,_type:'fiposLeadPulse',data,updatedAt}}]);
}

export const DEFAULT_SCRIPT = {
  ouverture: [
    'Bonjour {contact}, je suis {agent}. Je vous appelle dans le cadre d’un suivi commercial — vous avez deux minutes ?',
    'Nous accompagnons des entreprises comme {company} sur {angle}. C’est un sujet chez vous en ce moment ?',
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
  objections: [
    { q: '« Envoyez-moi un mail »', a: 'Bien sûr, je vous prépare une synthèse d’une page. Pour qu’elle soit utile : sur quoi voulez-vous que je concentre le comparatif — le délai de mise en œuvre ou le budget annuel ? Je vous l’envoie avant 17 h et je vous rappelle jeudi à 10 h pour en parler 5 minutes.' },
    { q: '« Je n’ai pas le temps »', a: 'Je suis bref : deux questions et je vous laisse. Est-ce que le process actuel vous fait perdre du temps sur la relance des devis ? … Dans ce cas, 12 minutes suffisent pour voir si ça vaut le coup. Mardi 9 h 30 ou mercredi 14 h ?' },
    { q: '« On a déjà un prestataire »', a: 'C’est bon signe : vous avez déjà un cadre. La plupart de nos clients étaient dans ce cas. L’idée n’est pas de remplacer, mais de comparer sur un point précis : le coût réel par dossier traité. Puis-je vous envoyer ce calcul, sans engagement ?' },
    { q: '« Rappelez plus tard »', a: 'Avec plaisir. Pour ne pas vous déranger deux fois : plutôt après vos vacances ou dès la reprise budgétaire ? Je note le créneau et je vous envoie une invitation d’agenda.' },
    { q: '« C’est trop cher »', a: 'Le budget est un vrai sujet, donc parlons retour : nos clients constatent en moyenne 18 % de temps administratif en moins. Si je vous montre le calcul sur votre volume, vous pourrez juger du rapport coût/bénéfice, sans engagement.' },
    { q: '« Ce n’est pas moi qui décide »', a: 'Merci de me le dire. Qui porte le sujet en interne ? Si vous me donnez son nom et son rôle, je prépare une note de deux lignes pour lui, et je vous mets en copie — vous gardez la main sur le dossier.' },
  ],
};

const cleanScript = (s) => ({
  ouverture: Array.isArray(s?.ouverture) ? s.ouverture.filter((x) => typeof x === 'string' && x.trim()).slice(0, 10).map((x) => x.trim().slice(0, 400)) : DEFAULT_SCRIPT.ouverture,
  decouverte: Array.isArray(s?.decouverte) ? s.decouverte.filter((x) => typeof x === 'string' && x.trim()).slice(0, 10).map((x) => x.trim().slice(0, 400)) : DEFAULT_SCRIPT.decouverte,
  closing: Array.isArray(s?.closing) ? s.closing.filter((x) => typeof x === 'string' && x.trim()).slice(0, 10).map((x) => x.trim().slice(0, 400)) : DEFAULT_SCRIPT.closing,
  objections: Array.isArray(s?.objections)
    ? s.objections
      .filter((o) => o && typeof o.q === 'string' && o.q.trim() && typeof o.a === 'string' && o.a.trim())
      .slice(0, 20)
      .map((o) => ({ q: o.q.trim().slice(0, 160), a: o.a.trim().slice(0, 1200) }))
    : DEFAULT_SCRIPT.objections,
});

export async function loadScript(workspace) {
  try {
    const { result } = await query(`*[_id=="${recordId(SCRIPT_ID, workspace)}"][0]{script}`);
    return cleanScript(result?.script || DEFAULT_SCRIPT);
  } catch {
    return DEFAULT_SCRIPT;
  }
}

export async function saveScript(script, workspace) {
  const clean = cleanScript(script);
  await mutate([{ createOrReplace: { _id: recordId(SCRIPT_ID, workspace), _type: 'fiposLpScript', updatedAt: new Date().toISOString(), script: clean } }]);
  return clean;
}

export const nextId = (prefix) => `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;
