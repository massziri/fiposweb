import {cookies} from 'next/headers';
import {notFound} from 'next/navigation';
import {currentUser} from '../../../lib/leadpulse/auth';
import Licenses from '../../../components/leadpulse/Licenses';
export const dynamic = 'force-dynamic';
export default async function Page() {
  if (!(await currentUser(await cookies()))?.superAdmin) notFound();
  return <main className="lp-root"><Licenses /></main>;
}
