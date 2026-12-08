import {prepareLead} from '../../src/lib/client/lead-payload.mjs';
import {confirmReceipt} from '../lib/receipt-core.mjs';
const respond=(statusCode,body)=>({statusCode,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'},body:JSON.stringify(body)});
export async function handler(event){
 if(process.env.HIM_ORDER_SUBMISSION_ENABLED!=='true')return respond(503,{status:'not_sent'});
 if(event.httpMethod!=='POST')return respond(405,{status:'not_sent'});
 const headers=Object.fromEntries(Object.entries(event.headers||{}).map(([k,v])=>[k.toLowerCase(),v]));
 try{
  const origin=new URL(headers.origin||'');
  if(origin.protocol!=='https:'||origin.host!==headers.host||!['homeinternetmatch.com','www.homeinternetmatch.com'].includes(origin.host))return respond(403,{status:'not_sent'});
  if(!/^application\/json(?:;|$)/i.test(headers['content-type']||''))return respond(415,{status:'not_sent'});
  if(event.isBase64Encoded||!event.body||event.body.length>24000)return respond(400,{status:'not_sent'});
  const input=JSON.parse(event.body),page=new URL(input.page_url);
  if(page.origin!==origin.origin)return respond(400,{status:'not_sent'});
  const payload=prepareLead(input,origin.origin+page.pathname);
  if(!payload)return respond(400,{status:'not_sent'});
  const result=await confirmReceipt(process.env.HIM_LEAD_WEBHOOK_URL||'',payload,fetch,{requireVersion:'him-safe-v1',receiverToken:process.env.HIM_RECEIVER_TOKEN});
  return respond(result.status==='acknowledged'?200:result.status==='not_sent'?400:502,result);
 }catch{return respond(400,{status:'not_sent'});}
}
