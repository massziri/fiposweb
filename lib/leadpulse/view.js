import { AGENT_SEED } from './seed';

export const STAGES = ['nouveau', 'qualifie', 'a_rappeler', 'barrage', 'perdu', 'faux'];
export const OUTCOMES = ['rdv', 'rappel', 'barrage', 'refus', 'faux'];

/* Vue filtrée par rôle : un agent ne voit que ses propres prospects et appels.
   Le manager voit l'intégralité des campagnes. Filtrage fait côté serveur. */
export function viewFor(state, user) {
  const isManager = user.role === 'manager';
  const prospects = isManager ? state.prospects : state.prospects.filter((p) => p.agentId === user.id);
  const ids = new Set(prospects.map((p) => p.id));
  const calls = state.calls.filter((c) => ids.has(c.prospectId));
  const campaigns = isManager
    ? state.campaigns
    : state.campaigns.filter((c) => (c.agents || []).includes(user.id) || prospects.some((p) => p.campaignId === c.id));
  return {
    user,
    agents: AGENT_SEED.map((a) => ({ id: a.id, name: a.name, role: a.role, city: a.city })),
    campaigns,
    prospects,
    calls,
    aiRuns: (state.aiRuns || []).slice(-12).reverse(),
    generatedAt: new Date().toISOString(),
  };
}
