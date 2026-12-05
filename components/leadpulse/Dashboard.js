'use client';

import { useMemo, useState } from 'react';
import { BarChart, LineChart } from './Charts';

const TODAY = '2026-12-05';
const label = { qualifie: 'RDV pris', a_rappeler: 'À rappeler', barrage: 'Barrage', perdu: 'Pas intéressé', faux: 'Faux numéro', nouveau: 'À appeler' };

function periodDays(period) {
  return period === 'today' ? 1 : period === '7' ? 7 : period === '30' ? 30 : 365;
}
const dayKey = (v) => (typeof v === 'string' ? v.slice(0, 10) : '');
const inWindow = (value, days) => {
  if (!value) return false;
  const d = new Date(value.slice(0, 10) + 'T12:00:00Z');
  const ref = new Date(TODAY + 'T12:00:00Z');
  return (ref - d) / 864e5 < days && ref >= d;
};

export default function Dashboard({ data }) {
  const [campaign, setCampaign] = useState('all');
  const [period, setPeriod] = useState('30');

  const kpi = useMemo(() => {
    const days = periodDays(period);
    const prospects = data.prospects.filter((p) => campaign === 'all' || p.campaignId === campaign);
    const ids = new Set(prospects.map((p) => p.id));
    const calls = data.calls.filter((c) => ids.has(c.prospectId) && inWindow(c.at, days));
    const todayCalls = data.calls.filter((c) => ids.has(c.prospectId) && dayKey(c.at) === TODAY);
    const reached = calls.filter((c) => c.outcome !== 'barrage' && c.outcome !== 'faux');
    const qual = prospects.filter((p) => p.stage === 'qualifie' && inWindow(p.lastCallAt, days));
    const contactable = prospects.filter((p) => p.stage !== 'faux').length || 1;
    const byAgent = data.agents.map((a) => {
      const own = prospects.filter((p) => p.agentId === a.id);
      const ownCalls = calls.filter((c) => c.agentId === a.id);
      const ownQual = own.filter((p) => p.stage === 'qualifie' && inWindow(p.lastCallAt, days)).length;
      return {
        ...a,
        calls: ownCalls.length,
        qual: ownQual,
        rate: ownCalls.length ? Math.round((ownQual / ownCalls.length) * 100) : 0,
        reach: ownCalls.length ? Math.round((ownCalls.filter((c) => c.outcome !== 'barrage' && c.outcome !== 'faux').length / ownCalls.length) * 100) : 0,
        todo: own.filter((p) => p.stage === 'nouveau' || p.stage === 'a_rappeler').length,
      };
    });
    const pipeline = ['qualifie', 'a_rappeler', 'barrage', 'nouveau'].map((s) => ({
      label: label[s], value: prospects.filter((p) => p.stage === s).length,
      color: s === 'qualifie' ? '#10b981' : s === 'a_rappeler' ? '#f59e0b' : s === 'barrage' ? '#8b95a8' : '#4f46e5',
    }));
    const outcomes = ['rdv', 'rappel', 'barrage', 'refus', 'faux'].map((o) => ({
      label: { rdv: 'RDV', rappel: 'À rappeler', barrage: 'Barrage', refus: 'Refus', faux: 'Faux n°' }[o],
      value: calls.filter((c) => c.outcome === o).length,
      color: o === 'rdv' ? '#10b981' : o === 'rappel' ? '#f59e0b' : o === 'barrage' ? '#8b95a8' : '#e5484d',
    }));
    const days7 = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(TODAY + 'T12:00:00Z');
      d.setUTCDate(d.getUTCDate() - (6 - i));
      const key = d.toISOString().slice(0, 10);
      return {
        label: d.toLocaleDateString('fr-FR', { weekday: 'short', timeZone: 'UTC' }),
        value: calls.filter((c) => dayKey(c.at) === key).length,
        qual: data.calls.filter((c) => ids.has(c.prospectId) && dayKey(c.at) === key && c.outcome === 'rdv').length,
      };
    });
    return {
      todayCalls: todayCalls.length,
      totalCalls: calls.length,
      reachRate: calls.length ? Math.round((reached.length / calls.length) * 100) : 0,
      qual: qual.length,
      conversion: calls.length ? Math.round((qual.length / calls.length) * 100) : 0,
      pipeline, outcomes, byAgent, days7,
      avgDuration: calls.length ? Math.round(calls.reduce((s, c) => s + (c.durationSec || 0), 0) / calls.length) : 0,
      prospects: prospects.length,
      contactable,
    };
  }, [data, campaign, period]);

  const maxAgent = Math.max(1, ...kpi.byAgent.map((a) => a.calls));

  return (
    <>
      <div className="lp-top">
        <div>
          <h1>Tableau de bord manager</h1>
          <p>Vue consolidée des campagnes clients France — {kpi.prospects} prospects suivis.</p>
        </div>
        <div className="lp-top-actions">
          <select className="lp-select-sm" value={campaign} onChange={(e) => setCampaign(e.target.value)} aria-label="Filtrer par campagne">
            <option value="all">Toutes les campagnes</option>
            {data.campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select className="lp-select-sm" value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Filtrer par période">
            <option value="today">Aujourd’hui</option>
            <option value="7">7 derniers jours</option>
            <option value="30">30 derniers jours</option>
            <option value="365">Tout l’historique</option>
          </select>
          <button type="button" className="lp-btn lp-btn-sm" onClick={() => window.print()}>Imprimer</button>
        </div>
      </div>

      <div className="lp-print-head">
        <b>LeadPulse MA — Rapport de prospection</b><br />
        Généré le {new Date().toLocaleDateString('fr-FR')} · {campaign === 'all' ? 'Toutes campagnes' : data.campaigns.find((c) => c.id === campaign)?.name}
      </div>

      <div className="lp-kpis">
        <div className="lp-kpi"><span>Appels aujourd’hui</span><b>{kpi.todayCalls}</b><small>{kpi.totalCalls} sur la période</small></div>
        <div className="lp-kpi"><span>Taux de joignabilité</span><b>{kpi.reachRate} %</b><small>hors barrage et faux numéro</small></div>
        <div className="lp-kpi"><span>Leads qualifiés (RDV)</span><b>{kpi.qual}</b><small><span className="up">conversion {kpi.conversion} %</span></small></div>
        <div className="lp-kpi"><span>Durée moyenne d’appel</span><b>{Math.floor(kpi.avgDuration / 60)}:{String(kpi.avgDuration % 60).padStart(2, '0')}</b><small>{kpi.prospects} prospects dans le périmètre</small></div>
      </div>

      <div className="lp-grid-2" style={{ marginBottom: '1rem' }}>
        <section className="lp-panel">
          <div className="lp-panel-head"><h2>Activité des 7 derniers jours</h2>
            <div className="lp-legend"><span><i style={{ background: '#4f46e5' }} />Appels</span><span><i style={{ background: '#10b981' }} />RDV</span></div>
          </div>
          <div className="lp-panel-body">
            <LineChart series={[
              { name: 'Appels', color: '#4f46e5', points: kpi.days7.map((d) => ({ label: d.label, value: d.value })) },
              { name: 'RDV', color: '#10b981', points: kpi.days7.map((d) => ({ label: d.label, value: d.qual })) },
            ]} label="Appels et RDV des 7 derniers jours" />
          </div>
        </section>
        <section className="lp-panel">
          <div className="lp-panel-head"><h2>Pipeline de qualification</h2></div>
          <div className="lp-panel-body"><BarChart data={kpi.pipeline} label="Répartition du pipeline" /></div>
        </section>
      </div>

      <div className="lp-grid-2">
        <section className="lp-panel">
          <div className="lp-panel-head"><h2>Performance par agent</h2><span className="lp-muted">Taux de conversion = RDV / appels</span></div>
          <div className="lp-panel-body" style={{ padding: 0 }}>
            <div className="lp-scroll">
              <table className="lp-table">
                <thead><tr><th>Agent</th><th>Appels</th><th>Joignabilité</th><th>RDV</th><th>Conversion</th><th>File</th></tr></thead>
                <tbody>
                  {kpi.byAgent.map((a) => (
                    <tr key={a.id}>
                      <td><b>{a.name}</b><br /><span className="lp-muted">{a.city}{a.role === 'manager' ? ' · manager' : ''}</span></td>
                      <td>
                        <div style={{ minWidth: 90 }}>
                          <div className="lp-bar-row" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}>
                            <div className="track"><div className="fill" style={{ width: `${(a.calls / maxAgent) * 100}%` }} /></div>
                          </div>
                          <span className="lp-muted">{a.calls}</span>
                        </div>
                      </td>
                      <td>{a.reach} %</td>
                      <td><span className="lp-tag chaud">{a.qual}</span></td>
                      <td>{a.rate} %</td>
                      <td>{a.todo}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
        <section className="lp-panel">
          <div className="lp-panel-head"><h2>Résultats d’appel</h2></div>
          <div className="lp-panel-body"><BarChart data={kpi.outcomes} height={200} label="Résultats d’appel" /></div>
        </section>
      </div>

      <section className="lp-panel" style={{ marginTop: '1rem' }}>
        <div className="lp-panel-head"><h2>Campagnes actives</h2><span className="lp-muted">Objectif vs leads qualifiés</span></div>
        <div className="lp-panel-body" style={{ padding: 0 }}>
          <div className="lp-scroll">
            <table className="lp-table">
              <thead><tr><th>Campagne</th><th>Client France</th><th>Prospects</th><th>Qualifiés</th><th>Objectif</th><th>Avancement</th><th>Statut</th></tr></thead>
              <tbody>
                {data.campaigns.map((c) => {
                  const own = data.prospects.filter((p) => p.campaignId === c.id);
                  const q = own.filter((p) => p.stage === 'qualifie').length;
                  const pct = Math.min(100, Math.round((q / Math.max(1, c.goal)) * 100));
                  return (
                    <tr key={c.id}>
                      <td><b>{c.name}</b><br /><span className="lp-muted">{c.sector}</span></td>
                      <td>{c.client}<br /><span className="lp-muted">{c.clientEmail}</span></td>
                      <td>{own.length}</td>
                      <td><span className="lp-tag chaud">{q}</span></td>
                      <td>{c.goal}</td>
                      <td>
                        <div className="lp-bar-row" style={{ gridTemplateColumns: 'minmax(0,1fr) 40px' }}>
                          <div className="track"><div className="fill" style={{ width: `${pct}%` }} /></div><b>{pct}%</b>
                        </div>
                      </td>
                      <td><span className={`lp-tag ${c.status === 'active' ? 'indigo' : 'neutral'}`}><span className="lp-dot" />{c.status === 'active' ? 'Active' : 'En pause'}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </>
  );
}
