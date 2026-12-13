import {validAccountingId} from '../../../../../lib/accountingId';
import {access} from '../../../../../lib/access';
import {query} from '../../../../../lib/operations';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'};
export async function GET(req,{params}){
 try{
  const a=await access(req.cookies,'comptabilite');
  if(!a||a.denied||a.role!=='manager')return new Response(null,{status:a?403:401,headers});
  const {id}=await params;
  if(!validAccountingId(id))return new Response(null,{status:404,headers});
  const {result:record}=await query(`*[_type=='fiposAccounting' && _id=='${id}' && owner=='${a.owner}' && coalesce(deleted,false)==false && hasPhoto==true][0]{_id}`);
  if(!record)return new Response(null,{status:404,headers});
  const {result}=await query(`*[_type=='fiposAccountingPhoto' && owner=='${a.owner}' && recordId=='${id}']|order(part asc){mime,data,part}`);
  const mime=result?.[0]?.mime;
  if(!['image/png','image/jpeg','image/webp'].includes(mime)||result.some((v,i)=>v.part!==i||v.mime!==mime||typeof v.data!=='string'))return new Response(null,{status:404,headers});
  return new Response(Buffer.from(result.map(v=>v.data).join(''),'base64'),{headers:{...headers,'Content-Type':mime}});
 }catch{return new Response(null,{status:503,headers});}
}
