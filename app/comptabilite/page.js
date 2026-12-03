import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {access} from '../../lib/access';
import SoftwarePage from '../../components/SoftwarePage';
export const metadata = { title: 'FIPOSWEB Comptabilité — Votre espace de gestion' };
export default async function Page() { const a=await access(await cookies(), 'comptabilite'); if(!a)redirect("/comptabilite/login");if(a.denied)redirect("/comptabilite/login?refus=1"); if(a.role==='kitchen')redirect('/cuisine'); return <SoftwarePage kind="comptabilite" title="FIPOSWEB Comptabilité" intro="Enregistrez vos écritures et suivez vos ventes, vos achats et votre solde dans le tableau de bord." />; }
