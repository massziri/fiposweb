'use client';
import { useState } from 'react';

const money = (n) => new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(n);
const menu = [['Café', 18], ['Thé à la menthe', 20], ['Jus d’orange', 28], ['Sandwich', 45], ['Salade', 55], ['Dessert', 32]];
const examples = [
  {id: 'FV-001', name: 'Atelier Atlas', kind: 'Vente', amount: 4800},
  {id: 'FA-002', name: 'Fournitures du Centre', kind: 'Achat', amount: 1250},
  {id: 'FV-003', name: 'Studio Horizon', kind: 'Vente', amount: 2750},
];

export default function SoftwareDemo({ kind }) {
  return kind === 'caisse' ? <Caisse /> : <Accounting />;
}

function Caisse() {
  const [table, setTable] = useState(1);
  const [tickets, setTickets] = useState({});
  const [done, setDone] = useState('');
  const lines = tickets[table] || {};
  const total = menu.reduce((sum, [name, price]) => sum + (lines[name] || 0) * price, 0);
  function change(name, delta) {
    setDone('');
    setTickets(old => { const ticket = old[table] || {}; return {...old, [table]: {...ticket,[name]: Math.max(0,(ticket[name] || 0)+delta)}}; });
  }
  return <div className="demo-grid">
    <section className="demo-panel"><h2>Plan de salle</h2><div className="demo-tables" aria-label="Choix de la table">{[1,2,3,4,5,6].map(n => <button type="button" key={n} aria-pressed={n===table} onClick={() => {setTable(n); setDone('');}}>Table {n}</button>)}</div><h2>Carte</h2><div className="demo-menu">{menu.map(([name, price]) => <button type="button" key={name} onClick={() => change(name,1)}><span>{name}</span><strong>{money(price)} +</strong></button>)}</div></section>
    <section className="demo-panel"><h2>Ticket · Table {table}</h2>{!total && <p className="muted">Ajoutez un article depuis la carte.</p>}<ul className="ticket-lines">{menu.filter(([name]) => lines[name] > 0).map(([name, price]) => <li key={name}><span>{lines[name]} × {name}</span><span>{money(price * lines[name])}</span><button type="button" aria-label={`Retirer un article : ${name}`} onClick={() => change(name,-1)}>−</button></li>)}</ul><div className="ticket-total"><span>Total</span><strong>{money(total)}</strong></div><button type="button" className="btn" disabled={!total} onClick={() => {setTickets(t => ({...t,[table]:{}})); setDone(`Encaissement simulé : ${money(total)}. Aucun paiement effectué.`);}}>Simuler l’encaissement</button><p role="status" className="muted">{done}</p></section>
  </div>;
}

function Accounting() {
  const [filter, setFilter] = useState('Toutes');
  const [rows, setRows] = useState(examples);
  const sales = rows.filter(r => r.kind === 'Vente').reduce((s,r)=>s+r.amount,0);
  const purchases = rows.filter(r => r.kind === 'Achat').reduce((s,r)=>s+r.amount,0);
  function add(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const amount = Number(data.get('amount'));
    const name = String(data.get('label')).trim();
    if (!name || !Number.isFinite(amount) || amount <= 0) return;
    setRows(old => [...old, {id: `DEMO-${old.length+1}`, name, amount, kind: data.get('kind')}]);
    setFilter('Toutes');
    form.reset();
  }
  return <>
    <div className="demo-kpis">{[['Ventes HT',sales],['Achats HT',purchases],['Solde indicatif HT',sales-purchases]].map(([label,val]) => <div key={label}><span>{label}</span><strong>{money(val)}</strong></div>)}</div>
    <div className="demo-grid ledger"><section className="demo-panel"><h2>Journal de démonstration</h2><div className="demo-filters">{['Toutes','Vente','Achat'].map(f => <button key={f} type="button" aria-pressed={filter===f} onClick={() => setFilter(f)}>{f}</button>)}</div><div className="demo-scroll"><table><thead><tr><th scope="col">Référence</th><th scope="col">Libellé</th><th scope="col">Type</th><th scope="col">Montant HT</th></tr></thead><tbody>{rows.filter(r => filter==='Toutes' || r.kind===filter).map(r => <tr key={r.id}><td>{r.id}</td><td>{r.name}</td><td>{r.kind}</td><td>{money(r.amount)}</td></tr>)}</tbody></table></div></section>
    <section className="demo-panel"><h2>Ajouter une écriture fictive</h2><form className="form" onSubmit={add}><label>Libellé fictif<input name="label" required maxLength={80} /></label><label>Type<select name="kind"><option>Vente</option><option>Achat</option></select></label><label>Montant HT (MAD)<input type="number" name="amount" min="0.01" max="100000000" step="0.01" required /></label><button type="submit" className="btn">Ajouter à la démo</button></form></section></div>
  </>;
}
