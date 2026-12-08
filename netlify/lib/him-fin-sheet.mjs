import {visitorCityRegion} from './him-visitor-location.mjs';
export function mapFinLead(payload,geo={},token=''){
 const contact=payload.form_type==='contact';
 const context=contact?'':[['Listed price',payload.listed_price],['Listed speed',payload.listed_speed],['Offer terms',payload.listed_terms],['Consent version',payload.consent_version]].filter(x=>x[1]).map(x=>x[0]+': '+x[1]).join('; ');
 return {...payload,message:[payload.message,context].filter(Boolean).join('\n'),source:'HomeInternetMatch',site_source:'HomeInternetMatch',consent:true,geoLocation:visitorCityRegion(geo),additional_services:'',him_receiver_token:token,...(contact?{dob:undefined,ssn:undefined}:{})};
}
export async function sendToFinSheet(lead,{endpoint,fetcher=globalThis.fetch}={}){
 let url;try{url=new URL(endpoint);if(url.protocol!=='https:'||url.hostname!=='script.google.com'||!/^\/macros\/s\/[^/]+\/exec$/.test(url.pathname)||url.username||url.password||url.search||url.hash||lead.him_receiver_token.length<32)return {status:'not_sent'};}catch{return {status:'not_sent'};}
 try{const r=await fetcher(url.href,{method:'POST',headers:{'Content-Type':'text/plain; charset=utf-8'},body:JSON.stringify(lead),redirect:'follow',signal:AbortSignal.timeout(25000)});const text=await r.text();if(!r.ok||text.length>16000)return {status:'unconfirmed'};const ack=JSON.parse(text);
 if(ack.status==='ok'&&ack.version==='fin-receiver-v1'&&ack.order_ref===lead.order_ref&&ack.sheet_saved===true&&Number.isInteger(ack.sheet_row)&&ack.sheet_row>=2&&ack.customer_email_status==='disabled'&&ack.source==='HomeInternetMatch')return {status:'acknowledged',order_ref:lead.order_ref};
 if(ack.status==='error'&&['validation_failed','reference_conflict'].includes(ack.code))return {status:'not_sent'};
 }catch{}
 return {status:'unconfirmed'};
}
