import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { currentUser } from '../../../lib/leadpulse/auth';
import Login from '../../../components/leadpulse/Login';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Connexion — LeadPulse MA' };

export default async function Page() {
  if (await currentUser(await cookies())) redirect('/leadpulse');
  return (
    <main className="lp-root">
      <Login />
    </main>
  );
}
