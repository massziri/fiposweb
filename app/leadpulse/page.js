import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { currentUser } from '../../lib/leadpulse/auth';
import App from '../../components/leadpulse/App';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'LeadPulse MA — Espace de prospection' };

export default async function Page() {
  const user = await currentUser(await cookies());
  if (!user) redirect('/leadpulse/login');
  return <App user={user} />;
}
