import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { currentUser } from '../../../../lib/leadpulse/auth';
import { loadState, saveState, nextId } from '../../../../lib/leadpulse/store';
import { analyzeNotes } from '../../../../lib/leadpulse/ai';
import { OUTCOMES, STAGES, viewFor } from '../../../../lib/leadpulse/view';
import { isManagerRole } from '../../../../lib/leadpulse/auth';
import { listUsers } from '../../../../lib/leadpulse/users';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const bad = (error, status = 400) => NextResponse.json({ ok: false, error }, { status });
const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const num = (v, min, max, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
};

export async function GET() {
  const store = await cookies();
  const user = await currentUser(store);
  if (!user) return bad('Connexion requise.', 401);
  let state, users;
  try {
    state = await loadState(user.workspace);
    users = await listUsers(user.workspace);
  } catch {
    return bad('Le service est momentanément indisponible.', 503);
  }
  return NextResponse.json({ ok: true, ...viewFor(state, user, users) });
}

export async function POST(req) {
  const store = await cookies();
  const user = await currentUser(store);
  if (!user) return bad('Connexion requise.', 401);
  if (req.headers.get('origin') !== req.nextUrl.origin || !req.headers.get('content-type')?.startsWith('application/json')) {
    return bad('Origine ou format non autorisé.', 403);
  }
  let data;
  try {
    const raw = await req.text();
    if (raw.length > 400000) return bad('Import trop volumineux.', 413);
    data = JSON.parse(raw);
  } catch {
    return bad('Format invalide.');
  }
  const action = str(data?.action, 40);
  if (!action) return bad('Action inconnue.');

  let state;
  try {
    state = await loadState(user.workspace);
  } catch {
    return bad('Le service est momentanément indisponible.', 503);
  }
  const manager = isManagerRole(user.role);
  const now = new Date().toISOString();
  const own = (p) => p && (manager || p.agentId === user.id);
  let users = [];
  try { users = await listUsers(user.workspace); } catch {}

  try {
    if (action === 'campaign.create') {
      if (!manager) return bad('Action réservée aux gérants et admins.', 403);
      const name = str(data.name, 120);
      if (name.length < 3) return bad('Le nom de la campagne est trop court.');
      const campaign = {
        id: nextId('lp-c'),
        name,
        client: str(data.client, 120) || 'Client à définir',
        clientEmail: str(data.clientEmail, 160),
        sector: str(data.sector, 80),
        angle: str(data.angle, 160) || 'votre activité',
        goal: num(data.goal, 1, 5000, 100),
        status: 'active',
        createdAt: now.slice(0, 10),
        agents: Array.isArray(data.agents) ? data.agents.filter((a) => typeof a === 'string').slice(0, 30) : [],
      };
      state.campaigns.unshift(campaign);
    } else if (action === 'campaign.status') {
      if (!manager) return bad('Action réservée aux gérants et admins.', 403);
      const c = state.campaigns.find((x) => x.id === data.campaignId);
      if (!c) return bad('Campagne introuvable.', 404);
      c.status = data.status === 'active' ? 'active' : 'paused';
    } else if (action === 'campaign.delete') {
      if (!manager) return bad('Action réservée aux gérants et admins.', 403);
      const id = str(data.campaignId, 60);
      const n = state.campaigns.length;
      state.campaigns = state.campaigns.filter((c) => c.id !== id);
      const dropped = new Set(state.prospects.filter((p) => p.campaignId === id).map((p) => p.id));
      state.prospects = state.prospects.filter((p) => p.campaignId !== id);
      state.calls = state.calls.filter((c) => !dropped.has(c.prospectId));
      if (state.campaigns.length === n) return bad('Campagne introuvable.', 404);
    } else if (action === 'prospect.import') {
      if (!manager) return bad('Import réservé aux gérants et admins.', 403);
      const campaign = state.campaigns.find((c) => c.id === data.campaignId);
      if (!campaign) return bad('Campagne introuvable.', 404);
      const rows = Array.isArray(data.rows) ? data.rows.slice(0, 2000) : [];
      if (!rows.length) return bad('Aucune ligne à importer.');
      const known = new Set(users.map((u) => u._id));
      const fallback = campaign.agents?.find((a) => known.has(a)) || users.find((u) => u.role === 'agent')?._id || users.find((u) => u._id !== user.id)?._id || user.id;
      let added = 0;
      let skipped = 0;
      rows.forEach((r, i) => {
        const company = str(r?.company, 150);
        const phone = str(r?.phone, 40);
        if (!company || phone.replace(/\D/g, '').length < 8) { skipped += 1; return; }
        let agentId = str(r?.agentId, 80);
        if (!known.has(agentId)) agentId = fallback;
        if (!agentId) { skipped += 1; return; }
        state.prospects.push({
          id: nextId('lp-p'),
          campaignId: campaign.id,
          company,
          siret: str(r?.siret, 20).replace(/\s/g, ''),
          contact: str(r?.contact, 120) || 'Contact à identifier',
          position: str(r?.position, 100),
          phone,
          email: str(r?.email, 160),
          city: str(r?.city, 80),
          sector: str(r?.sector, 60) || campaign.sector,
          agentId,
          stage: 'nouveau',
          score: null,
          attempts: 0,
          callbackAt: null,
          lastCallAt: null,
          createdAt: now.slice(0, 10),
          notes: '',
        });
        added += 1;
      });
      const saved = state;
      await saveState(saved, user.workspace);
      return NextResponse.json({ ok: true, added, skipped, ...viewFor(saved, user, users) });
    } else if (action === 'prospect.assign') {
      if (!manager) return bad('Action réservée aux gérants et admins.', 403);
      const ids = Array.isArray(data.ids) ? data.ids.slice(0, 500) : [];
      const agentId = str(data.agentId, 80);
      if (!users.some((u) => u._id === agentId)) return bad('Agent introuvable. Créez d’abord son compte dans « Comptes ».');
      let changed = 0;
      state.prospects.forEach((p) => {
        if (ids.includes(p.id)) { p.agentId = agentId; changed += 1; }
      });
      if (!changed) return bad('Aucun prospect sélectionné.', 400);
    } else if (action === 'prospect.update') {
      const p = state.prospects.find((x) => x.id === data.prospectId);
      if (!p) return bad('Prospect introuvable.', 404);
      if (!own(p)) return bad('Ce prospect appartient à un autre agent.', 403);
      if (typeof data.stage === 'string') {
        if (!STAGES.includes(data.stage)) return bad('Statut inconnu.');
        p.stage = data.stage;
        if (data.stage === 'qualifie') p.score = p.score || 'chaud';
      }
      if (typeof data.score === 'string' && ['chaud', 'tiede', 'froid'].includes(data.score)) p.score = data.score;
      if (typeof data.callbackAt === 'string') p.callbackAt = data.callbackAt ? str(data.callbackAt, 25) : null;
      if (typeof data.agentId === 'string' && manager && users.some((u) => u._id === data.agentId)) p.agentId = data.agentId;
      if (typeof data.notes === 'string') p.notes = str(data.notes, 4000);
    } else if (action === 'prospect.delete') {
      if (!manager) return bad('Action réservée aux gérants et admins.', 403);
      const id = str(data.prospectId, 60);
      const n = state.prospects.length;
      state.prospects = state.prospects.filter((p) => p.id !== id);
      state.calls = state.calls.filter((c) => c.prospectId !== id);
      if (state.prospects.length === n) return bad('Prospect introuvable.', 404);
    } else if (action === 'call.log') {
      const p = state.prospects.find((x) => x.id === data.prospectId);
      if (!p) return bad('Prospect introuvable.', 404);
      if (!own(p)) return bad('Ce prospect appartient à un autre agent.', 403);
      const outcome = str(data.outcome, 20);
      if (!OUTCOMES.includes(outcome)) return bad('Résultat d’appel inconnu.');
      state.calls.push({
        id: nextId('lp-k'),
        prospectId: p.id,
        agentId: user.id,
        campaignId: p.campaignId,
        at: now.slice(0, 16),
        durationSec: num(data.durationSec, 0, 7200, 0),
        outcome,
        score: p.score || null,
      });
      p.attempts = (p.attempts || 0) + 1;
      p.lastCallAt = now.slice(0, 16);
      p.stage = outcome === 'rdv' ? 'qualifie'
        : outcome === 'rappel' ? 'a_rappeler'
          : outcome === 'barrage' ? 'barrage'
            : outcome === 'refus' ? 'perdu' : 'faux';
      p.score = outcome === 'rdv' ? 'chaud' : outcome === 'rappel' ? 'tiede' : 'froid';
      if (outcome === 'rappel' && typeof data.callbackAt === 'string' && data.callbackAt) p.callbackAt = str(data.callbackAt, 25);
      if (typeof data.notes === 'string' && data.notes.trim()) p.notes = str(data.notes, 4000);
    } else if (action === 'ai.analyze') {
      const p = state.prospects.find((x) => x.id === data.prospectId);
      if (!p) return bad('Prospect introuvable.', 404);
      if (!own(p)) return bad('Ce prospect appartient à un autre agent.', 403);
      const notes = str(data.notes, 6000) || p.notes;
      if (notes.length < 12) return bad('Ajoutez quelques notes d’appel (au moins une phrase).');
      const campaign = state.campaigns.find((c) => c.id === p.campaignId);
      const analysis = analyzeNotes(notes, {
        company: p.company, contact: p.contact, position: p.position, city: p.city,
        sector: p.sector || campaign?.sector, slot: str(data.slot, 60),
      });
      p.notes = notes;
      p.score = analysis.score;
      p.aiSummary = analysis.summary;
      state.aiRuns = [...(state.aiRuns || []), {
        id: nextId('lp-ai'), prospectId: p.id, agentId: user.id, at: now, score: analysis.score, summary: analysis.summary,
      }].slice(-40);
      const saved = state;
      await saveState(saved, user.workspace);
      return NextResponse.json({ ok: true, analysis, ...viewFor(saved, user, users) });
    } else {
      return bad('Action inconnue.');
    }
    const saved = state;
    await saveState(saved, user.workspace);
    return NextResponse.json({ ok: true, ...viewFor(saved, user, users) });
  } catch (e) {
    console.error('LeadPulse: action refusée', e?.message);
    return bad('Enregistrement impossible pour le moment.', 503);
  }
}
