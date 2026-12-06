import { cookies } from 'next/headers';
import { currentUser } from '../../../../lib/leadpulse/auth';
import { listLicenses, getUserById, patchUser, deleteUser, isOwner } from '../../../../lib/leadpulse/users';
export const dynamic = 'force-dynamic';
const reply = (data, status=200) => Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
export async function GET() {
  if (!(await currentUser(await cookies()))?.superAdmin) return reply({error:'Accès réservé.'},403);
  try { return reply({accounts:await listLicenses()}); } catch { return reply({error:'Service indisponible.'},503); }
}
export async function POST(req) {
  if (!(await currentUser(await cookies()))?.superAdmin || req.headers.get('origin') !== req.nextUrl.origin || !req.headers.get('content-type')?.startsWith('application/json')) return reply({error:'Accès réservé.'},403);
  try {
    const raw = await req.text();
    if (raw.length>4096) return reply({error:'Requête trop longue.'},413);
    const {id, action, expires} = JSON.parse(raw);
    const target = await getUserById(id);
    if (!target || isOwner(target) || target.deletedAt) return reply({error:'Compte non modifiable.'},404);
    if (action === 'remove') await deleteUser(target._id);
    else if (action === 'term') {
      const date = new Date(expires);
      if (typeof expires !== 'string' || !Number.isFinite(+date) || +date <= Date.now()) return reply({error:'Choisissez une échéance future.'},400);
      await patchUser(target._id,{expiresAt:date.toISOString()});
    } else return reply({error:'Action inconnue.'},400);
    return reply({ok:true});
  } catch { return reply({error:'Modification impossible.'},503); }
}
