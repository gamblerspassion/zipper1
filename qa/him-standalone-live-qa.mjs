import {randomBytes} from 'node:crypto';
import {HIM_LEAD_WEBHOOK_URL,mapHimLead,sendToHimSheet} from '../netlify/lib/him-fin-sheet.mjs';
import {prepareLead} from '../src/lib/client/lead-payload.mjs';
import assert from 'node:assert/strict';
const id=()=>randomBytes(16).toString('hex').toUpperCase();
const common={first_name:'QA LIVE TEST',email:'qa@example.test',adult_confirmed:'true'};
const cases=[
 {...common,form_type:'contact',order_ref:'IA-C-'+id(),subject:'HIM QA LIVE TEST - DO NOT PROCESS',message:'Synthetic QA contact inquiry, do not process. No service address or ZIP supplied.',consent_version:'contact-2026-12-03',page_url:'https://homeinternetmatch.com/contact/'},
 {...common,form_type:'signup',order_ref:'IA-'+id(),last_name:'DO NOT PROCESS',phone:'5135550100',address:'123 Example Street',city:'Cincinnati',state:'OH',zip:'45240',provider:'Frontier',provider_slug:'frontier',plan:'QA TEST ONLY',listed_price:'60',dob:'1990-01-01',identity_verification_required:'false',identity_verification_status:'not_required',consent_version:'service-request-2026-12-08-compact',need:'Synthetic QA only — do not process',page_url:'https://homeinternetmatch.com/',message:'Synthetic QA; Referred by: QA test fixture'}
];
const health=await fetch(HIM_LEAD_WEBHOOK_URL,{signal:AbortSignal.timeout(20000)});
const healthBody=await health.json();
console.log('HEALTH',JSON.stringify({status:healthBody.status,version:healthBody.version}));
assert.equal(healthBody.status,'ok');assert.equal(healthBody.version,'him-receiver-v1');
let failures=0;
for(const input of cases){
 try{
 const clean=prepareLead(input,input.page_url);assert(clean);
 const lead=mapHimLead(clean,{city:'Cincinnati',subdivision:{name:'Ohio'}});
 let receipt;
 const result=await sendToHimSheet(lead,{fetcher:async(url,opts)=>{const response=await fetch(url,opts);const content=await response.text();try{receipt=JSON.parse(content)}catch{};return new Response(content,{status:response.status});}});
 console.log('LIVE_RECEIPT',JSON.stringify({type:input.form_type,reference:input.order_ref,backend_status:result.status,status:receipt?.status,version:receipt?.version,sheet_saved:receipt?.sheet_saved,sheet_row:receipt?.sheet_row,internal_email_status:receipt?.internal_email_status,customer_email_status:receipt?.customer_email_status,code:receipt?.code}));
 assert.equal(result.status,'acknowledged');assert.equal(receipt.sheet_saved,true);assert(['accepted','gmail_sent'].includes(receipt.internal_email_status));assert.equal(receipt.customer_email_status,'disabled');
 }catch(e){failures++;console.log('LIVE_FAILURE',input.form_type,String(e.message));}
}
if(failures)process.exitCode=1;
