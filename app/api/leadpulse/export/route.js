import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { currentUser } from '../../../../lib/leadpulse/auth';
import { loadState } from '../../../../lib/leadpulse/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""').replace(/[\r\n]+/g, ' ')}"`;

export async function GET(req) {
  const store = await cookies();
  const user = currentUser(store);
  if (!user) return new NextResponse('Connexion requise.', { status: 401 });
  let state;
  try {
    state = await loadState(user.workspace);
  } catch {
    return new NextResponse('Service indisponible.', { status: 503 });
  }
  const url = new URL(req.url);
  const campaignId = url.searchParams.get('campaign') || '';
  const scope = url.searchParams.get('scope') || 'qualifie';
  const campaign = state.campaigns.find((c) => c.id === campaignId);
  if (campaignId && !campaign) return new NextResponse('Campagne introuvable.', { status: 404 });
  if (!campaign && !['admin','gerant'].includes(user.role)) return new NextResponse('Campagne requise.', { status: 400 });

  let rows = state.prospects.filter((p) => (campaign ? p.campaignId === campaign.id : true));
  if (scope === 'qualifie') rows = rows.filter((p) => p.stage === 'qualifie');
  if (!['admin','gerant'].includes(user.role)) rows = rows.filter((p) => p.agentId === user.id);

  const headers = ['Entreprise', 'SIRET', 'Contact', 'Poste', 'Téléphone', 'E-mail', 'Ville', 'Secteur', 'Statut', 'Score', 'Agent', 'Dernier appel', 'Rappel prévu', 'Résumé IA'];
  const agentName = (id) => ({ 'lp-u-1': 'Karim El Amrani', 'lp-u-2': 'Salma Benali', 'lp-u-3': 'Youssef Chraibi', 'lp-u-4': 'Imane Tazi' }[id] || '—');
  const label = { qualifie: 'RDV pris (qualifié)', a_rappeler: 'À rappeler', barrage: 'Barrage secrétaire', perdu: 'Pas intéressé', faux: 'Faux numéro', nouveau: 'À appeler' };
  const lines = [headers.map(csvCell).join(';')];
  rows.forEach((p) => {
    lines.push([
      p.company, p.siret, p.contact, p.position, p.phone, p.email, p.city, p.sector,
      label[p.stage] || p.stage, p.score || '', agentName(p.agentId), p.lastCallAt || '', p.callbackAt || '', p.aiSummary || '',
    ].map(csvCell).join(';'));
  });
  const name = campaign ? `leadpulse-${campaign.client.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}` : 'leadpulse-tous-les-leads';
  return new NextResponse('\uFEFF' + lines.join('\r\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${name}-${new Date().toISOString().slice(0, 10)}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
