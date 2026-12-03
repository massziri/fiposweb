'use client';
import { useEffect, useState } from 'react';

const money = (cents) => new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(cents / 100);

export default function Operations({ kind }) {
  const caisse = kind === 'caisse';
  const [rows, setRows] = useState([]);
  const [catalogue, setCatalogue] = useState([]);
  const [items, setItems] = useState({});
  const [table, setTable] = useState(1);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  async function pull() {
    const res = await fetch('/api/operations', { cache: 'no-store' });
    if (!res.ok) throw new Error('La lecture du journal a échoué.');
    const data = await res.json();
    setRows(data.rows);
    setCatalogue(data.catalogue);
  }

  useEffect(() => {
    pull().catch((e) => setMessage(e.message)).finally(() => setLoading(false));
  }, []);

  const sales = rows.filter((r) => r._type === 'fiposSale');
  const entries = rows.filter((r) => r._type === 'fiposEntry');
  const ventes = [...sales, ...entries.filter((r) => r.kind === 'Vente')].reduce((s, r) => s + r.cents, 0);
  const achats = entries.filter((r) => r.kind === 'Achat').reduce((s, r) => s + r.cents, 0);
  const total = items ? catalogue.reduce((sum, p) => sum + (items[p.id] || 0) * p.cents, 0) : 0;

  async function saveSale(e) {
    e.preventDefault();
    const lines = Object.fromEntries(Object.entries(items).filter(([, n]) => n > 0));
    if (!Object.keys(lines).length) {
      setMessage('Ajoutez au moins un article au ticket.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const res = await fetch('/api/operations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sale', id: crypto.randomUUID(), table: Number(table), items: lines }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setMessage(data?.error || 'L’enregistrement a échoué. Vérifiez le journal avant de ressaisir.');
        return;
      }
      setItems({});
      setMessage('Vente enregistrée.');
      await pull();
    } catch {
      setMessage('Service indisponible. Vérifiez le journal avant de ressaisir.');
    } finally {
      setBusy(false);
    }
  }

  async function saveEntry(e) {
    e.preventDefault();
    const values = new FormData(e.currentTarget);
    setBusy(true);
    setMessage('');
    try {
      const res = await fetch('/api/operations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'entry',
          id: crypto.randomUUID(),
          label: values.get('label'),
          kind: values.get('kind'),
          cents: Math.round(Number(values.get('amount')) * 100),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setMessage(data?.error || 'L’enregistrement a échoué. Vérifiez le journal avant de ressaisir.');
        return;
      }
      e.currentTarget.reset();
      setMessage('Écriture enregistrée.');
      await pull();
    } catch {
      setMessage('Service indisponible. Vérifiez le journal avant de ressaisir.');
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/';
  }

  if (loading) return <p className="muted">Chargement de votre espace…</p>;

  return (
    <div className="ops">
      <div className="demo-kpis">
        <div>
          <span>Ventes encaissées</span>
          <strong>{money(ventes)}</strong>
        </div>
        <div>
          <span>Achats</span>
          <strong>{money(achats)}</strong>
        </div>
        <div>
          <span>Solde indicatif</span>
          <strong>{money(ventes - achats)}</strong>
        </div>
      </div>
      <div className="demo-grid">
        <section className="demo-panel">
          <h2>{caisse ? 'Nouvelle vente' : 'Nouvelle écriture'}</h2>
          {caisse ? (
            <form className="form" onSubmit={saveSale}>
              <label>
                Table
                <select value={table} onChange={(e) => setTable(Number(e.target.value))}>
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
              {catalogue.map((p) => (
                <label key={p.id}>
                  {p.name} · {money(p.cents)}
                  <input
                    type="number"
                    min="0"
                    max="99"
                    step="1"
                    value={items[p.id] || ''}
                    onChange={(e) => setItems({ ...items, [p.id]: Number(e.target.value) })}
                  />
                </label>
              ))}
              <button className="btn" type="submit" disabled={busy || !total}>
                {busy ? 'Enregistrement…' : `Encaisser ${money(total)}`}
              </button>
            </form>
          ) : (
            <form className="form" onSubmit={saveEntry}>
              <label>
                Libellé
                <input name="label" required maxLength={120} />
              </label>
              <label>
                Type
                <select name="kind">
                  <option>Vente</option>
                  <option>Achat</option>
                </select>
              </label>
              <label>
                Montant (MAD)
                <input type="number" name="amount" min="0.01" max="10000000" step="0.01" required />
              </label>
              <button className="btn" type="submit" disabled={busy}>
                {busy ? 'Enregistrement…' : 'Enregistrer l’écriture'}
              </button>
            </form>
          )}
        </section>
        <section className="demo-panel">
          <h2>Journal</h2>
          <p className="muted">
            {caisse ? 'Vos dernières ventes enregistrées.' : 'Vos dernières écritures et ventes de caisse.'}
          </p>
          <div className="demo-scroll">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Opération</th>
                  <th>Montant</th>
                </tr>
              </thead>
              <tbody>
                {(caisse ? sales : [...entries, ...sales.map((s) => ({ ...s, kind: 'Vente', label: `Caisse · Table ${s.table}` }))])
                  .slice(0, 30)
                  .map((r) => (
                    <tr key={r._id}>
                      <td>{new Date(r.createdAt).toLocaleString('fr-MA')}</td>
                      <td>{r.kind === 'Vente' || caisse ? r.label || `Table ${r.table}` : r.label}</td>
                      <td>{money(r.cents)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
            {!(caisse ? sales : rows).length && <p>Aucune opération enregistrée.</p>}
          </div>
          <button type="button" className="btn outline" onClick={logout} style={{ marginTop: '1rem' }}>
            Se déconnecter
          </button>
        </section>
      </div>
      {message && (
        <p role="status" style={{ marginTop: '0.75rem' }}>
          {message}
        </p>
      )}
    </div>
  );
}
