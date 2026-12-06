import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { currentUser, isManagerRole } from '../../../../lib/leadpulse/auth';
import { createUser, deleteUser, getUserByEmail, getUserById, listUsers, patchUser, publicUser, workspaceOf, isOwner, ownerId, lpUserId } from '../../../../lib/leadpulse/users';
import { loadScript, saveScript, DEFAULT_SCRIPT } from '../../../../lib/leadpulse/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const bad = (error, status = 400) => NextResponse.json({ ok: false, error }, { status });
const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const ROLES = ['admin', 'gerant', 'agent'];

export async function GET() {
  const store = await cookies();
  const me = await currentUser(store);
  if (!me) return bad('Connexion requise.', 401);
  if (!isManagerRole(me.role)) return bad('Action réservée aux gérants et admins.', 403);
  const users = await listUsers(me.workspace);
  return NextResponse.json({ ok: true, users: users.map(publicUser), me: { id: me.id, role: me.role } });
}

export async function POST(req) {
  const store = await cookies();
  const me = await currentUser(store);
  if (!me) return bad('Connexion requise.', 401);
  if (req.headers.get('origin') !== req.nextUrl.origin || !req.headers.get('content-type')?.startsWith('application/json')) {
    return bad('Origine ou format non autorisé.', 403);
  }
  let data;
  try {
    const raw = await req.text();
    if (raw.length > 120000) return bad('Requête trop grande.', 413);
    data = JSON.parse(raw);
  } catch {
    return bad('Format invalide.');
  }
  const action = str(data?.action, 40);
  const adminOnly = (cond) => (cond ? null : bad('Action réservée à l’Admin.', 403));

  try {
    if (action === 'user.create') {
      const gate = await adminOnly(me.role === 'admin');
      if (gate) return gate;
      const name = str(data?.name, 120);
      const email = str(data?.email, 200).toLowerCase();
      const password = typeof data?.password === 'string' ? data.password : '';
      const role = str(data?.role, 20);
      if (name.length < 2) return bad('Nom trop court.');
      if (!EMAIL_RE.test(email)) return bad('Adresse e-mail invalide.');
      if (password.length < 10 || Buffer.byteLength(password) > 72) return bad('Le mot de passe doit contenir au moins 10 caractères.');
      if (!ROLES.includes(role)) return bad('Rôle inconnu.');
      if (lpUserId(email) === ownerId() || await getUserByEmail(email)) return bad('Un compte existe déjà avec cet e-mail.');
      const bcrypt = (await import('bcryptjs')).default;
      const user = await createUser({ name, email, passwordHash: await bcrypt.hash(password, 10), role, workspace:me.workspace, ownerId:me.ownerId });
      return NextResponse.json({ ok: true, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    }

    if (action === 'user.update') {
      const id = str(data?.userId, 80);
      if (!id) return bad('Compte inconnu.', 404);
      if (isManagerRole(me.role)) {
        const target = await getUserById(id);
        if (!target || target.deletedAt || workspaceOf(target) !== me.workspace || (isOwner(target) && target._id !== me.id)) return bad('Compte introuvable.', 404);
        if ((data?.password || target.role !== 'agent') && me.role !== 'admin') return bad('Seul un Admin peut modifier un Admin.', 403);
      } else {
        return bad('Action réservée aux gérants et admins.', 403);
      }
      const patch = {};
      if (typeof data?.disabled === 'boolean') {
        const gate = await adminOnly(me.role === 'admin');
        if (gate) return gate;
        if (data.disabled && id === me.id) return bad('Impossible de désactiver votre propre compte.');
        patch.disabled = data.disabled;
      }
      if (typeof data?.name === 'string' && data.name.trim().length >= 2) patch.name = data.name.trim().slice(0, 120);
      if (typeof data?.role === 'string' && ROLES.includes(data.role)) {
        const gate = await adminOnly(me.role === 'admin');
        if (gate) return gate;
        if (id === me.id && data.role !== me.role) return bad('Impossible de changer votre propre rôle.');
        patch.role = data.role;
      }
      if (typeof data?.password === 'string' && data.password) {
        if (data.password.length < 10 || Buffer.byteLength(data.password) > 72) return bad('Le mot de passe doit contenir au moins 10 caractères.');
        const bcrypt = (await import('bcryptjs')).default;
        patch.passwordHash = await bcrypt.hash(data.password, 10);
      }
      if (!Object.keys(patch).length) return bad('Rien à modifier.');
      await patchUser(id, patch);
      return NextResponse.json({ ok: true });
    }

    if (action === 'user.delete') {
      const gate = await adminOnly(me.role === 'admin');
      if (gate) return gate;
      const id = str(data?.userId, 80);
      if (!id) return bad('Compte inconnu.', 404);
      if (id === me.id) return bad('Impossible de supprimer votre propre compte.');
      const target = await getUserById(id);
      if (!target || target.deletedAt || isOwner(target) || workspaceOf(target) !== me.workspace) return bad("Compte introuvable.", 404);
      await deleteUser(id);
      return NextResponse.json({ ok: true });
    }

    if (action === 'script.save') {
      if (!isManagerRole(me.role)) return bad('Action réservée aux gérants et admins.', 403);
      const script = await saveScript(data?.script || {}, me.workspace);
      return NextResponse.json({ ok: true, script });
    }

    return bad('Action inconnue.');
  } catch (e) {
    console.error('LeadPulse admin: action refusée', e?.message);
    return bad('Enregistrement impossible pour le moment.', 503);
  }
}

