import { isManagerRole } from './auth';

export const STAGES = ['nouveau', 'qualifie', 'a_rappeler', 'barrage', 'perdu', 'faux'];
export const OUTCOMES = ['rdv', 'rappel', 'barrage', 'refus', 'faux'];

/* Vue filtrée par rôle : un agent ne voit que ses propres prospects et appels.
   Un gérant ou un admin voit l'intégralité. Filtrage côté serveur. */
export function viewFor(state, user, users = []) {
  const manager = isManagerRole(user.role);
  const prospects = manager ? state.prospects : state.prospects.filter((p) => p.agentId === user.id);
  const ids = new Set(prospects.map((p) => p.id));
  const calls = state.calls.filter((c) => ids.has(c.prospectId));
  const campaigns = manager
    ? state.campaigns
    : state.campaigns.filter((c) => (c.agents || []).includes(user.id) || prospects.some((p) => p.campaignId === c.id));
  return {
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
    agents: users.filter((u) => !u.disabled).map((u) => ({ id: u._id, name: u.name, role: u.role })),
    campaigns,
    prospects,
    calls,
    aiRuns: (state.aiRuns || []).slice(-12).reverse(),
    generatedAt: new Date().toISOString(),
  };
}
