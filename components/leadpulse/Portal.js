'use client';

import { useMemo, useState } from 'react';

const LABEL = { qualifie: 'RDV pris (qualifié)', a_rappeler: 'À rappeler', barrage: 'Barrage secrétaire', perdu: 'Pas intéressé', faux: 'Faux numéro', nouveau: 'À appeler' };

export default function Portal({ data }) {
  const [campaignId, setCampaignId] = useState(data.campaigns[0]?.id || '');
  const campaign = data.campaigns.find((c) => c.id === campaignId) || data.campaigns[0];
  const leads = useMemo(
    () => data.prospects.filter((p) => p.campaignId === campaignId && p.stage === 'qualifie'),
    [data.prospects, campaignId],
  );

  return (
    <>
      <div className="lp-top">
        <div>
          <h1>Portail client France</h1>
          <p>Vue livrable : uniquement les leads qualifiés de la campagne sélectionnée, prête à transmettre au client final.</p>
        </div>
        <div className="lp-top-actions">
          <select className="lp-select-sm" value={campaignId} onChange={(e) => setCampaignId(e.target.value)} aria-label="Campagne client">
            {data.campaigns.map((c) => <option key={c.id} value={c.id}>{c.client} — {c.name}</option>)}
          </select>
          <a className="lp-btn lp-btn-sm" href={`/api/leadpulse/export?campaign=${campaignId}&scope=qualifie`}>Export CSV</a>
          <button className="lp-btn lp-btn-primary lp-btn-sm" type="button" onClick={() => window.print()}>Rapport PDF / impression</button>
        </div>
      </div>

      <div className="lp-print-head">
        <b>LeadPulse MA — Livraison de leads qualifiés</b><br />
        Client : {campaign?.client} · Campagne : {campaign?.name} · {leads.length} leads qualifiés · édité le {new Date().toLocaleDateString('fr-FR')}
      </div>

      <div className="lp-kpis" style={{ gridTemplateColumns: 'repeat(3, minmax(0,1fr))' }}>
        <div className="lp-kpi"><span>Leads qualifiés livrés</span><b>{leads.length}</b><small>objectif contractuel : {campaign?.goal}</small></div>
        <div className="lp-kpi"><span>Taux d’atteinte de l’objectif</span><b>{Math.min(100, Math.round((leads.length / Math.max(1, campaign?.goal || 1)) * 100))} %</b><small>{campaign?.client}</small></div>
        <div className="lp-kpi"><span>Villes couvertes</span><b>{new Set(leads.map((l) => l.city)).size}</b><small>{new Set(leads.map((l) => l.sector)).size} secteurs</small></div>
      </div>

      <section className="lp-panel">
        <div className="lp-panel-head">
          <h2>{campaign?.client} — leads validés</h2>
          <span className="lp-muted">Chaque lead a été qualifié par téléphone (RDV confirmé).</span>
        </div>
        <div className="lp-panel-body" style={{ padding: 0 }}>
          {leads.length === 0 ? (
            <p className="lp-muted" style={{ padding: '1rem' }}>Aucun lead qualifié pour cette campagne pour l’instant.</p>
          ) : (
            <div className="lp-scroll" style={{ maxHeight: 560 }}>
              <table className="lp-table">
                <thead><tr><th>Entreprise</th><th>Contact</th><th>Poste</th><th>Téléphone</th><th>E-mail</th><th>Ville</th><th>SIRET</th><th>Qualifié le</th></tr></thead>
                <tbody>
                  {leads.map((l) => (
                    <tr key={l.id}>
                      <td><b>{l.company}</b><br /><span className="lp-muted">{l.sector}</span></td>
                      <td>{l.contact}</td>
                      <td><span className="lp-muted">{l.position || '—'}</span></td>
                      <td className="lp-mono">{l.phone}</td>
                      <td className="lp-muted">{l.email || '—'}</td>
                      <td>{l.city}</td>
                      <td className="lp-mono">{l.siret || '—'}</td>
                      <td>{l.lastCallAt ? l.lastCallAt.slice(0, 10) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <section className="lp-panel" style={{ marginTop: '1rem' }}>
        <div className="lp-panel-head"><h2>Comment lire ce rapport</h2></div>
        <div className="lp-panel-body">
          <p className="lp-help">
            Seuls les prospects au statut « RDV pris (qualifié) » figurent ici : le contact a été joint, le besoin a été exprimé et un rendez-vous a été accepté.
            Les prospects « à rappeler », « barrage secrétaire » ou « pas intéressé » restent dans la base opérationnelle mais ne sont pas livrés au client, conformément à l’engagement de livraison.
            L’export CSV utilise le point-virgule (compatible Excel français) et l’encodage UTF-8 avec BOM.
          </p>
        </div>
      </section>
    </>
  );
}
