import {cookies} from 'next/headers';
import {notFound,redirect} from 'next/navigation';
import {access} from '../../../../lib/access';
import {query} from '../../../../lib/operations';
import PrintPiece from '../../../../components/PrintPiece';
export const metadata={title:'Justificatif — FIPOSWEB Comptabilité',robots:{index:false,follow:false}};
export default async function Page({params}){
 const a=await access(await cookies(),'comptabilite');
 if(!a||a.denied||a.role!=='manager')redirect('/comptabilite/login');
 const {id}=await params;
 if(!/^fipos-acc-[a-f0-9-]{36}$/.test(id))notFound();
 const {result:r}=await query(`*[_type=='fiposAccounting' && _id=='${id}' && owner=='${a.owner}' && hasPhoto==true][0]{label,reference,date}`);
 if(!r)notFound();
 return <PrintPiece id={id} title={r.label} reference={r.reference} date={r.date}/>;
}
