import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { currentUser } from '../../../lib/leadpulse/auth';
import { countUsers } from '../../../lib/leadpulse/users';
import Login from '../../../components/leadpulse/Login';
import Signup from '../../../components/leadpulse/Signup';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Connexion — LeadPulse MA' };

export default async function Page() {
  if (await currentUser(await cookies())) redirect('/leadpulse');
  const total = await countUsers().catch(() => -1);
  return (
    <main className="lp-root">
      {total === 0 ? <Signup /> : <Login />}
    </main>
  );
}
