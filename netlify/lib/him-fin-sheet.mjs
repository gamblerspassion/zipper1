import {visitorCityRegion} from './him-visitor-location.mjs';
// Independent Home Internet Match receiver, not the FIN spreadsheet.
export const HIM_LEAD_WEBHOOK_URL='https://script.google.com/macros/s/AKfycbzNZnKM-GU06uit5VBcsiMuZpE-iWLBvu2muyF8iib-IJgu7Vg7NzTwtfmUp4CAV1V2Fw/exec';
function monthlyPrice(value){
 const m=/^\$?(\d{1,5}(?:\.\d{1,2})?)(?:\s*\/\s*mo)?$/i.exec(String(value??'').trim());
 return m?'$'+m[1]+'/mo':'';
}
export function mapFinLead(payload,geo={}){
 const contact=payload.form_type==='contact';
 const price=monthlyPrice(payload.listed_price);
 const context=contact?'':[['Monthly price',price],['Listed price',price?'':payload.listed_price],['Listed speed',payload.listed_speed],['Offer terms',payload.listed_terms],['Consent version',payload.consent_version]].filter(x=>x[1]).map(x=>x[0]+': '+x[1]).join('; ');
 return {...payload,message:[payload.message,context].filter(Boolean).join('\n'),source:'HomeInternetMatch',site_source:'HomeInternetMatch',consent:true,geoLocation:visitorCityRegion(geo),additional_services:'',...(contact?{dob:undefined,ssn:undefined}:{identity_entry_complete:payload.identity_verification_required==='true'&&payload.identity_verification_status==='provided'&&/^\d{9}$/.test(payload.ssn||'')})};
}
export async function sendToFinSheet(lead,{fetcher=globalThis.fetch}={}){
 // Address and ZIP belong to service orders, not general contact inquiries.
 if(!lead.order_ref)return {status:'not_sent'};
 if(lead.form_type==='signup'&&(!lead.address||!/^\d{5}$/.test(lead.zip||'')))return {status:'not_sent'};
 const originalRef=lead.order_ref;
 const wireRef=originalRef.replace(/^IA-C-([A-F0-9]{32})$/,'IA-$1');
 if(!/^(?:IA-[A-F0-9]{32}|FIN-[A-F0-9]{8})$/.test(wireRef))return {status:'not_sent'};
 if(lead.form_type==='signup'&&!lead.plan)return {status:'not_sent'};
 try{const r=await fetcher(HIM_LEAD_WEBHOOK_URL,{method:'POST',headers:{'Content-Type':'text/plain; charset=utf-8'},body:JSON.stringify({...lead,order_ref:wireRef}),redirect:'follow',signal:AbortSignal.timeout(25000)});const text=await r.text();if(!r.ok||text.length>16000)return {status:'unconfirmed'};const ack=JSON.parse(text);
 if(ack.status==='ok'&&ack.version==='fin-receiver-v1'&&ack.order_ref===wireRef&&ack.sheet_saved===true&&Number.isInteger(ack.sheet_row)&&ack.sheet_row>=2&&ack.customer_email_status==='disabled'&&(ack.source===undefined||ack.source==='HomeInternetMatch'))return {status:'acknowledged',order_ref:originalRef};
 if(ack.status==='error'&&['validation_failed','reference_conflict'].includes(ack.code))return {status:'not_sent'};
 }catch{}
 return {status:'unconfirmed'};
}
