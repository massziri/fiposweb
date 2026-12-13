export const companyFields = Object.freeze([
  ['societe_nom', 'Raison sociale', 120], ['societe_ice', 'ICE', 30],
  ['societe_if', 'IF', 30], ['societe_rc', 'RC', 30], ['societe_patente', 'Patente', 30],
  ['societe_adresse', 'Adresse', 240], ['societe_tel', 'Téléphone', 40],
  ['societe_email', 'E-mail de la société', 160],
]);
export const companyProjection = companyFields.map(([key]) => key).join(',');
export function normaliseCompany(body, strict = false) {
  if (!body || Array.isArray(body) || typeof body !== 'object') throw new Error('Paramètres invalides.');
  return Object.fromEntries(companyFields.map(([key, label, max]) => {
    const raw = body[key] ?? '';
    if (strict && (typeof raw !== 'string' || raw.trim().length > max)) throw new Error(`${label} : valeur invalide (maximum ${max} caractères).`);
    const value = typeof raw === 'string' ? raw.trim().slice(0, max) : '';
    if (strict && key === 'societe_email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) throw new Error('Adresse e-mail de la société invalide.');
    return [key, value];
  }));
}
