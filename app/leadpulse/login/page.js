import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AGENTS, currentUser, publicAgent } from '../../../lib/leadpulse/auth';
import Login from '../../../components/leadpulse/Login';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Connexion — LeadPulse MA' };

export default async function Page() {
  if (currentUser(await cookies())) redirect('/leadpulse');
  const demo = AGENTS.map((a) => ({ ...publicAgent(a), password: a.password }));
  return (
    <main className="lp-root">
      <Login demo={demo} />
    </main>
  );
}
