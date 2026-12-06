'use client';

import { useEffect, useState } from 'react';
import PasswordInput from '../PasswordInput';

const ROLE_LABEL = { admin: 'Admin', gerant: 'Gérant', agent: 'Agent téléprospecteur' };
const ROLE_HELP = {
  admin: 'Tout : campagnes, comptes (créer des Admins, Gérants, Agents), script, portail.',
  gerant: 'Campagnes, import, script, dashboard, portail — pas de gestion des comptes Admin.',
  agent: 'Poste d’appel : sa propre file de prospects, qualification, assistant IA.',
};

export default function Accounts({ me }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'agent' });
  const [pwdFor, setPwdFor] = useState(null);
  const [pwd, setPwd] = useState('');

  async function load() {
    setLoading(true);
    try {
      const res = await fetch('/api/leadpulse/admin', { cache: 'no-store' });
      const out = await res.json().catch(() => null);
      if (res.status === 401) { window.location.href = '/leadpulse/login'; return; }
      if (!res.ok || !out?.ok) { setErr(out?.error || 'Chargement impossible.'); } else {
        setUsers(out.users);
        setErr('');
      }
    } catch {
      setErr('Le service est momentanément indisponible.');
    }
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function post(payload) {
    setBusy(true); setErr(''); setMsg('');
    try {
      const res = await fetch('/api/leadpulse/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const out = await res.json().catch(() => null);
      if (!res.ok || !out?.ok) { setErr(out?.error || 'Action refusée.'); return false; }
      setMsg('Modification enregistrée.');
      await load();
      return true;
    } catch {
      setErr('Le service est momentanément indisponible.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function create(e) {
    e.preventDefault();
    const ok = await post({ action: 'user.create', ...form });
    if (ok) { setOpen(false); setForm({ name: '', email: '', password: '', role: 'agent' }); }
  }

  const isAdmin = me.role === 'admin';

  return (
    <>
      <div className="lp-top">
        <div>
          <h1>Comptes & rôles</h1>
          <p>Créez les comptes de vos téléprospecteurs et gérants. Aucune inscription libre : l’Admin contrôle tout.</p>
        </div>
        <div className="lp-top-actions">
          <button className="lp-btn lp-btn-primary" type="button" onClick={() => setOpen(true)} disabled={!isAdmin}>+ Nouveau compte</button>
        </div>
      </div>
      {!isAdmin && <p className="lp-help" style={{ marginBottom: '.7rem' }}>En tant que Gérant, vous pouvez modifier les noms, mots de passe et désactiver des comptes Agents, mais seul un Admin crée des comptes ou change des rôles.</p>}
      {err && <p className="lp-error" style={{ marginBottom: '.7rem' }}>{err}</p>}
      {msg && <p className="lp-ok" style={{ marginBottom: '.7rem' }}>{msg}</p>}

      <section className="lp-panel">
        <div className="lp-panel-head"><h2>{users.length} compte(s)</h2></div>
        <div className="lp-panel-body" style={{ padding: 0 }}>
          {loading ? <p className="lp-muted" style={{ padding: '1rem' }}>Chargement…</p> : (
            <div className="lp-scroll">
              <table className="lp-table">
                <thead><tr><th>Nom</th><th>E-mail</th><th>Rôle</th><th>État</th><th>Actions</th></tr></thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className={u.disabled ? '' : ''}>
                      <td><b>{u.name}</b>{u.id === me.id && <span className="lp-muted"> (vous)</span>}</td>
                      <td className="lp-muted">{u.email}</td>
                      <td><span className="lp-tag indigo">{ROLE_LABEL[u.role] || u.role}</span><br /><span className="lp-muted" style={{ fontSize: 11 }}>{ROLE_HELP[u.role]}</span></td>
                      <td>{u.disabled ? <span className="lp-tag froid">Désactivé</span> : <span className="lp-tag chaud">Actif</span>}</td>
                      <td>
                        <div className="lp-inline">
                          <button className="lp-btn lp-btn-sm" type="button" onClick={() => { setPwdFor(u.id); setPwd(''); }} disabled={busy}>Mot de passe</button>
                          {isAdmin && u.id !== me.id && (
                            <>
                              <select className="lp-select-sm" value={u.role} onChange={(e) => post({ action: 'user.update', userId: u.id, role: e.target.value })}>
                                <option value="agent">Agent</option>
                                <option value="gerant">Gérant</option>
                                <option value="admin">Admin</option>
                              </select>
                              <button className="lp-btn lp-btn-sm" type="button" onClick={() => post({ action: 'user.update', userId: u.id, disabled: !u.disabled })}>
                                {u.disabled ? 'Réactiver' : 'Désactiver'}
                              </button>
                              <button className="lp-btn lp-btn-sm" type="button" onClick={() => { if (window.confirm(`Supprimer le compte de ${u.name} ?`)) post({ action: 'user.delete', userId: u.id }); }}>Supprimer</button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {open && (
        <div className="lp-modal" role="dialog" aria-modal="true" aria-label="Nouveau compte">
          <div className="lp-modal-card">
            <button className="lp-btn lp-btn-sm lp-modal-close" type="button" onClick={() => setOpen(false)}>Fermer</button>
            <h3>Créer un compte</h3>
            <form className="lp-form" onSubmit={create} style={{ marginTop: '.8rem' }}>
              <label>Nom complet<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} /></label>
              <label>Adresse e-mail (identifiant)<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></label>
              <label>Mot de passe (10 caractères minimum)<PasswordInput value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" required minLength={10} /></label>
              <label>Rôle
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  <option value="agent">Agent téléprospecteur</option>
                  <option value="gerant">Gérant</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
              <p className="lp-help">{ROLE_HELP[form.role]}</p>
              <button className="lp-btn lp-btn-primary" type="submit" disabled={busy}>{busy ? 'Création…' : 'Créer le compte'}</button>
            </form>
          </div>
        </div>
      )}

      {pwdFor && (
        <div className="lp-modal" role="dialog" aria-modal="true" aria-label="Nouveau mot de passe">
          <div className="lp-modal-card" style={{ width: 'min(460px, 100%)' }}>
            <button className="lp-btn lp-btn-sm lp-modal-close" type="button" onClick={() => setPwdFor(null)}>Fermer</button>
            <h3>Nouveau mot de passe</h3>
            <form
              className="lp-form" style={{ marginTop: '.8rem' }}
              onSubmit={async (e) => { e.preventDefault(); if (await post({ action: 'user.update', userId: pwdFor, password: pwd })) setPwdFor(null); }}
            >
              <label>Mot de passe (10 caractères minimum)<PasswordInput value={pwd} onChange={(e) => setPwd(e.target.value)} autoComplete="new-password" required minLength={10} /></label>
              <button className="lp-btn lp-btn-primary" type="submit" disabled={busy}>{busy ? 'Enregistrement…' : 'Définir'}</button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
