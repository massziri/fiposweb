import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {access} from '../../lib/access';
import SoftwarePage from '../../components/SoftwarePage';
export const metadata = { title: 'FIPOSWEB Caisse — Votre espace de gestion' };
export default async function Page() { const a=await access(await cookies(), 'caisse'); if(!a)redirect('/caisse/login');if(a.denied)redirect('/caisse/login?refus=1'); if(a.role==='kitchen')redirect('/cuisine'); return <SoftwarePage kind="caisse" title="FIPOSWEB Caisse" intro="Créez vos tickets de caisse, encaissez vos ventes et suivez-les dans votre journal." />; }
