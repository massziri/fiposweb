import {query,readSession,sessionCookie,userId} from './operations';
export async function access(cookies){
 const session=readSession(cookies.get(sessionCookie)?.value);
 if(!session)return null;
 const id=userId(session.email);
 const {result}=await query(`*[_id=="${id}" && _type=="fiposUser"][0]{role,teamOwner,disabled}`);
 if(!result||result.disabled)return null;
 if(result.role==='kitchen')return /^fipos-user-[a-f0-9]{32}$/.test(result.teamOwner||'')?{id,owner:result.teamOwner,role:'kitchen'}:null;
 if(result.role!=null&&result.role!=='manager')return null;
 return {id,owner:id,role:'manager'};
}
export const sameOrigin=req=>req.headers.get('origin')===req.nextUrl.origin&&req.headers.get('content-type')?.startsWith('application/json');
