import {prepareLead} from '../../src/lib/client/lead-payload.mjs';
import {mapFinLead,sendToFinSheet} from '../lib/him-fin-sheet.mjs';
const respond=(status,body)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export const config={rateLimit:{windowLimit:12,windowSize:60,aggregateBy:['ip','domain']}};
export default async function handler(request,context){
 if(process.env.HIM_ORDER_SUBMISSION_ENABLED!=='true')return respond(503,{status:'not_sent'});
 if(request.method!=='POST')return respond(405,{status:'not_sent'});
 try{
  const origin=new URL(request.headers.get('origin')||'');const target=new URL(request.url);
  if(origin.protocol!=='https:'||origin.origin!==target.origin||!['homeinternetmatch.com','www.homeinternetmatch.com'].includes(origin.host))return respond(403,{status:'not_sent'});
  if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||''))return respond(415,{status:'not_sent'});
  const raw=await request.text();if(!raw||Buffer.byteLength(raw,'utf8')>24000)return respond(400,{status:'not_sent'});
  const input=JSON.parse(raw),page=new URL(input.page_url);if(page.origin!==origin.origin)return respond(400,{status:'not_sent'});
  const payload=prepareLead(input,origin.origin+page.pathname);if(!payload)return respond(400,{status:'not_sent'});
  const result=await sendToFinSheet(mapFinLead(payload,context?.geo,process.env.HIM_RECEIVER_TOKEN||''),{endpoint:process.env.HIM_FIN_LEAD_WEBHOOK_URL});
  return respond(result.status==='acknowledged'?200:result.status==='not_sent'?400:502,result);
 }catch{return respond(400,{status:'not_sent'});}
}
