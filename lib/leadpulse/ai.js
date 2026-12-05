/* Analyseur de notes d'appel : déterministe, sans dépendance externe.
   Produit résumé structuré, score Chaud/Tiède/Froid, objections, e-mail RDV. */

const SIGNALS = {
  chaud: ['budget validé', 'budget prevu', 'signe', 'rdv', 'rendez-vous', 'interesse', 'urgent', 'decision', 'valide', 'devis accepte', 'rappelle demain', 'venir', 'visite'],
  froid: ['pas interesse', 'refus', 'aucun besoin', 'pas de budget', 'ne souhaite pas', 'jamais', 'faux numero', 'pas concerné', 'pas concerne'],
  objections: [
    ['mail', ['envoyez', 'mail', 'email', 'documentation', 'plaquette', 'devis par ecrit', 'par écrit']],
    ['temps', ['pas le temps', 'occupe', 'occupé', 'en reunion', 'en réunion', 'pressé', 'presse']],
    ['prestataire', ['prestataire', 'fournisseur actuel', 'deja un', 'déjà un', 'contrat en cours', 'travaille deja']],
    ['rappeler', ['rappelez', 'rappelle', 'plus tard', 'dans un mois', 'apres les vacances', 'après les vacances', 'rentree']],
    ['prix', ['trop cher', 'budget serre', 'budget serré', 'tarif', 'coûteux', 'couteux', 'concurrence moins cher']],
    ['decision', ['pas moi', 'mon directeur', 'ma direction', 'valide avec', 'comite', 'comité', 'pas décideur', 'pas decideur']],
  ],
};

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function analyzeNotes(notes, context = {}) {
  const text = String(notes || '').trim();
  const low = norm(text);
  const hits = (list) => list.filter((w) => low.includes(norm(w)));

  const hot = hits(SIGNALS.chaud).length;
  const cold = hits(SIGNALS.froid).length;
  const objections = SIGNALS.objections.filter(([, words]) => words.some((w) => low.includes(norm(w)))).map(([k]) => k);

  let score = 'tiede';
  if (cold > hot) score = 'froid';
  else if (hot > cold || (hot >= 2 && objections.length <= 1)) score = 'chaud';
  if (!text) score = 'froid';

  const sentences = text.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
  const need = sentences.filter((s) => /(besoin|cherche|veut|souhaite|objectif|projet|remplacer|reduire|redu|gagner|digitalis)/i.test(s)).slice(0, 3);
  const blockers = sentences.filter((s) => /(mais| cependant| sauf| probleme| problème| bloque| frein| budget| delai| délai)/i.test(s)).slice(0, 2);

  const summary = [
    `Contexte : ${context.company ? `${context.company} (${context.city || 'France'})` : 'prospect français'} — ${context.contact || 'interlocuteur'}${context.position ? `, ${context.position}` : ''}.`,
    need.length ? `Besoin exprimé : ${need.join(' ')}` : 'Besoin exprimé : à préciser, l’échange est resté au niveau de la découverte.',
    blockers.length ? `Points de vigilance : ${blockers.join(' ')}` : 'Points de vigilance : aucun frein explicite relevé pendant l’appel.',
    `Suite recommandée : ${score === 'chaud' ? 'confirmer le rendez-vous par e-mail et préparer un ordre du jour en 3 points.' : score === 'tiede' ? 'relancer avec un cas client du même secteur sous 48 h.' : 'classer et réessayer dans 3 mois, ou sortir le contact de la campagne.'}`,
  ].join('\n');

  const rdv = context.slot || 'mardi à 10 h 00';
  const email = `Objet : Confirmation de notre rendez-vous — ${context.company || 'votre société'}

Bonjour ${context.contact || 'Madame, Monsieur'},

Je vous confirme notre rendez-vous du ${rdv} (30 minutes, visioconférence ou téléphone, comme vous préférez).

Ordre du jour proposé :
1. Votre situation actuelle${context.sector ? ` dans le secteur ${context.sector}` : ''} et les points de friction identifiés.
2. ${need[0] ? need[0].slice(0, 140) : 'Les options réalistes au regard de votre volume et de votre budget.'}
3. Le coût réel et le calendrier de mise en œuvre, sans engagement.

Si ce créneau ne convient plus, répondez simplement à cet e-mail avec deux disponibilités : je m’adapte.

Bien cordialement,
${context.agentName || 'L’équipe LeadPulse MA'}
LeadPulse MA — prospection B2B France`;

  return {
    score,
    summary,
    objections,
    email,
    keywords: [...new Set([...hits(SIGNALS.chaud), ...hits(SIGNALS.froid)])].slice(0, 8),
    analyzedAt: new Date().toISOString(),
  };
}
