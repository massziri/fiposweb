import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { currentUser, isManagerRole } from '../../../../lib/leadpulse/auth';
import { loadScript } from '../../../../lib/leadpulse/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const store = await cookies();
  const user = await currentUser(store);
  if (!user) return NextResponse.json({ ok: false, error: 'Connexion requise.' }, { status: 401 });
  const script = await loadScript(user.workspace);
  return NextResponse.json({ ok: true, script });
}
