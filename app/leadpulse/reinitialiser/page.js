import Reset from '../../../components/leadpulse/Reset';

export const metadata = { title: 'Nouveau mot de passe — LeadPulse MA' };
export const dynamic = 'force-dynamic';

export default async function Page({ searchParams }) {
  const params = await searchParams;
  const token = typeof params?.token === 'string' ? params.token : '';
  const email = typeof params?.email === 'string' ? params.email : '';
  return (
    <main className="lp-root">
      <Reset token={token} email={email} />
    </main>
  );
}
