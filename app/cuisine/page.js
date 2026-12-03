import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {access} from '../../lib/access';
import Kitchen from '../../components/Kitchen';
export const metadata={title:'Cuisine — FIPOSWEB'};
export default async function Page(){const a=await access(await cookies(), 'caisse');if(!a)redirect('/caisse/login');if(a.denied)redirect('/caisse/login?refus=1');return <main className="wrap section"><p className="eyebrow">FIPOSWEB</p><h1>Cuisine</h1>{a.role==='manager'&&<a href="/caisse">← Retour à la caisse</a>}<Kitchen/></main>;}
