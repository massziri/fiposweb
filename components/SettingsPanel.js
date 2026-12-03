'use client';
import { useState } from 'react';

const VAT = [0, 7, 10, 14, 20];
const PAYMENTS = [['especes', 'Espèces'], ['carte', 'Carte'], ['autre', 'Autre']];

export default function SettingsPanel({ cfg, onSaved }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  async function save(e) {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setMsg('');
    const payload = {
      businessName: v.businessName,
      currency: v.currency,
      vatRate: Number(v.vatRate),
      receiptHeader: v.receiptHeader,
      receiptFooter: v.receiptFooter,
      payments: { especes: v.p_especes === 'on', carte: v.p_carte === 'on', autre: v.p_autre === 'on' },
    };
    try {
      const r = await fetch('/api/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j?.ok) {
        setMsg(j?.error || 'Enregistrement non confirmé. Réessayez.');
        return;
      }
      onSaved(j.settings);
      setMsg('Réglages enregistrés.');
    } catch {
      setMsg('Service indisponible. Réessayez.');
    } finally {
      setBusy(false);
    }
  }

  const loaded = Boolean(cfg);
  const s = cfg || {};
  return (
    <section className="demo-panel">
      <h2>Réglages de la caisse</h2>
      <form className="form" key={loaded ? 'loaded' : 'default'} onSubmit={save}>
        <label>
          Nom de l’établissement
          <input name="businessName" required maxLength={120} defaultValue={s.businessName || ''} />
        </label>
        <div className="form-row">
          <label>
            Devise
            <select name="currency" defaultValue={s.currency || 'MAD'}>
              {['MAD', 'EUR', 'USD'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Taux de TVA
            <select name="vatRate" defaultValue={String(s.vatRate ?? 20)}>
              {VAT.map((v) => (
                <option key={v} value={v}>
                  {v} %
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          En-tête du ticket
          <input name="receiptHeader" maxLength={200} defaultValue={s.receiptHeader || ''} />
        </label>
        <label>
          Pied du ticket
          <input name="receiptFooter" maxLength={200} defaultValue={s.receiptFooter || ''} />
        </label>
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend style={{ padding: 0 }}>Modes de paiement acceptés</legend>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            {PAYMENTS.map(([key, label]) => (
              <label key={key} style={{ display: 'flex', alignItems: 'center', gap: '.3rem', fontWeight: 400 }}>
                <input type="checkbox" name={`p_${key}`} defaultChecked={s.payments?.[key] !== false} />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <button className="btn" type="submit" disabled={busy}>
          {busy ? 'Enregistrement…' : 'Enregistrer les réglages'}
        </button>
        {msg && (
          <p role="status">
            {msg}
          </p>
        )}
        <p className="muted">
          Ces réglages s’appliquent à la caisse (devise, TVA affichée sur le ticket, modes de paiement). L’impression ESC/POS et la gestion des utilisateurs et rôles ne sont pas encore disponibles.
        </p>
      </form>
    </section>
  );
}
