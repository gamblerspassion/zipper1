import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {prepareLead} from '../src/lib/client/lead-payload.mjs';
import {confirmReceipt} from '../netlify/lib/receipt-core.mjs';
const source=readFileSync(new URL('../appscript/Code.gs',import.meta.url),'utf8');
const token='synthetic-only-token-'.repeat(3);
const config={HIM_RECEIVER_TOKEN:token,HIM_SHEET_ID:'memory-only',HIM_INTERNAL_EMAIL:'ops@example.test',HIM_RESEND_FROM_EMAIL:'notify@example.test',HIM_RESEND_REPLY_TO:'support@example.test',HIM_RESEND_API_KEY:'fake-test-token'};
function harness(){
 const rows=[],requests=[],locks={held:false};
 const read=(r,c)=>String(rows[r-1]?.[c-1]??'');
 const set=(r,c,v)=>{while(rows.length<r)rows.push([]);rows[r-1][c-1]=v;};
 const sheet={getLastColumn:()=>rows[0]?.length||0,getLastRow:()=>rows.length,getMaxColumns:()=>1000,insertColumnsAfter(){},appendRow(values){rows.push(Array.from(values));},
 getRange(r,c,n=1,m=1){return {getDisplayValues:()=>Array.from({length:n},(_,i)=>Array.from({length:m},(_,j)=>read(r+i,c+j))),setValue:v=>set(r,c,v),createTextFinder(ref){return {matchEntireCell(){return this;},findNext(){for(let i=0;i<n;i++)if(read(r+i,c)===ref)return {getRow:()=>r+i};return null;}};}};}};
 const ctx=vm.createContext({PropertiesService:{getScriptProperties:()=>({getProperty:k=>config[k]??null})},ContentService:{MimeType:{JSON:'json'},createTextOutput:s=>({text:s,setMimeType(){return this;}})},LockService:{getScriptLock:()=>({tryLock(){assert(!locks.held);locks.held=true;return true;},releaseLock(){assert(locks.held);locks.held=false;}})},SpreadsheetApp:{openById(id){assert.equal(id,'memory-only');return {getSheetByName:n=>{assert.equal(n,'Leads');return sheet;}};}},UrlFetchApp:{fetch(url,opts){assert(url.startsWith('https://api.resend.com/'));requests.push({url,method:opts.method,body:opts.payload?JSON.parse(opts.payload):null,key:opts.headers['Idempotency-Key']});const body=opts.method==='post'?{id:'fake-'+requests.length}:{last_event:'delivered'};return {getResponseCode:()=>200,getContentText:()=>JSON.stringify(body)};}}});
 vm.runInContext(source,ctx);rows.push(Array.from(vm.runInContext('BASE_HEADERS.slice()',ctx)));
 const post=envelope=>{ctx.envelope=envelope;return JSON.parse(vm.runInContext('doPost({postData:{contents:JSON.stringify(envelope)}}).text',ctx));};
 return {rows,requests,post,locks};
}
const order={form_type:'signup',order_ref:'IA-'+'A'.repeat(32),first_name:'Synthetic',last_name:'Test',email:'qa@example.test',phone:'4135550100',address:'123 Test Street',city:'Amherst',state:'MA',zip:'01002',dob:'1901-02-03',provider:'Xfinity',provider_slug:'xfinity',plan:'300 Mbps',adult_confirmed:'true',consent_version:'test-only',identity_verification_required:'false',identity_verification_status:'not_required'};
const contact={form_type:'contact',order_ref:'IA-C-'+'B'.repeat(32),first_name:'Synthetic',email:'qa@example.test',subject:'Test contact',message:'Synthetic rehearsal only',adult_confirmed:'true',consent_version:'test-only'};
test('actual receiver code stores one synthetic signup and acknowledges exact reference through strict receipt contract',async()=>{
 const h=harness(),payload=prepareLead(order,'https://homeinternetmatch.com/zip-results/');
 assert(payload);
 const mock=async(url,req)=>{assert.equal(url,'https://script.google.com/macros/s/TEST_ENDPOINT/exec');return new Response(JSON.stringify(h.post(JSON.parse(req.body))));};
 const opts={requireVersion:'him-safe-v1',receiverToken:token};
 const result=await confirmReceipt('https://script.google.com/macros/s/TEST_ENDPOINT/exec',payload,mock,opts);
 assert.deepEqual(result,{status:'acknowledged',order_ref:order.order_ref});
 assert.equal(h.rows.length,2);const stored=Object.fromEntries(h.rows[0].map((k,i)=>[k,h.rows[1][i]]));
 assert.equal(stored.order_ref,order.order_ref);assert.equal(stored.plan,order.plan);assert.equal(stored.zip,order.zip);assert.equal(stored.ssn,'');assert.equal(stored.internal_email_status,'accepted');assert.equal(stored.customer_email_status,'accepted');
 const sent=h.requests.filter(r=>r.method==='post');assert.equal(sent.length,2);assert.equal(new Set(sent.map(r=>r.key)).size,2);
 for(const r of sent){assert(r.body.html.includes(order.order_ref));assert(!r.body.html.includes(order.dob));assert(!JSON.stringify(r.body).includes(token));}
 const replay=await confirmReceipt('https://script.google.com/macros/s/TEST_ENDPOINT/exec',payload,mock,opts);assert.deepEqual(replay,result);
 assert.equal(h.rows.length,2);assert.equal(h.requests.filter(r=>r.method==='post').length,2);
 const conflict=h.post({receiver_token:token,payload:{...payload,email:'different@example.test'}});assert.equal(conflict.code,'reference_conflict');assert.equal(h.rows.length,2);assert(!h.locks.held);
});
test('contact path stores no DOB or SSN and sends exactly two mocked notifications',()=>{
 const h=harness(),payload=prepareLead(contact,'https://homeinternetmatch.com/contact/');assert(payload);
 assert.equal(h.post({receiver_token:'bad',payload}).code,'unauthorized');assert.equal(h.rows.length,1);
 assert.equal(h.post({receiver_token:token,payload:{...payload,dob:order.dob}}).code,'validation_failed');assert.equal(h.rows.length,1);
 const result=h.post({receiver_token:token,payload});assert.equal(result.status,'ok');assert.equal(result.order_ref,contact.order_ref);assert.equal(h.rows.length,2);assert.equal(h.requests.length,2);
 const stored=Object.fromEntries(h.rows[0].map((k,i)=>[k,h.rows[1][i]]));assert.equal(stored.dob,'');assert.equal(stored.ssn,'');assert(!h.locks.held);
});
