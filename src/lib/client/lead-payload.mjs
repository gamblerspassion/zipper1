/** Service requests include DOB only via the approved receiver. SSNs are only accepted for explicitly required provider families. */
import {requiresProviderSsn,isAdultDob} from "./identity-requirements.mjs";
const KEYS=['order_ref','first_name','last_name','phone','email','address','city','state','zip','provider','plan','need','install_date','requested_provider','requested_provider_slug','subject','message','adult_confirmed','consent_version','provider_slug','listed_price','listed_speed','listed_terms','dob','identity_verification_required','identity_verification_status','ssn'];
const sensitive=/\b\d{3}[- ]\d{2}[- ]\d{4}\b|\b(?:ssn|social security(?: number)?|date of birth|dob|credit card|card number|cvv)\s*[:=]\s*\S/i;
export function createLeadReference(kind='signup',random=globalThis.crypto){const bytes=random.getRandomValues(new Uint8Array(16));return 'IA-'+(kind==='contact'?'C-':'')+Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();}
export function prepareLead(data,pageUrl){
 if(!data||!['signup','contact'].includes(data.form_type))return null;
 if(Object.keys(data).some(k=>/^(social_security_number|date_of_birth|identity_number|payment_card|card_number)$/i.test(k)))return null;
 const clean={form_type:data.form_type,page_url:pageUrl};
 for(const k of KEYS){if(typeof data[k]==='string'&&data[k].trim())clean[k]=data[k].trim().slice(0,k==='message'?2000:500);}
 if(!/^IA-[A-Z0-9-]{5,80}$/i.test(clean.order_ref||'')||!clean.first_name||!/^\S+@[^\s@]+\.[^\s@]+$/.test(clean.email||'')||clean.adult_confirmed!=='true'||!clean.consent_version)return null;
 if(Object.entries(clean).some(([k,v])=>k!=='ssn'&&typeof v==='string'&&sensitive.test(v)))return null;
 if(clean.form_type==='signup'&&(!isAdultDob(clean.dob)||clean.identity_verification_required!==String(requiresProviderSsn(clean.requested_provider_slug||clean.provider_slug||clean.provider))||clean.identity_verification_status!==(clean.identity_verification_required==='true'?'provided':'not_required')||(clean.identity_verification_required==='true'?!/^\d{9}$/.test(clean.ssn||''):!!clean.ssn)))return null;
 if(clean.form_type==='contact'&&(clean.dob||clean.ssn))return null;
 if(clean.form_type==='signup'&&(!clean.last_name||!clean.address||!clean.city||!/^[A-Z]{2}$/.test(clean.state||'')||!/^\d{5}$/.test(clean.zip||'')||!/^\d{10}$/.test((clean.phone||'').replace(/\D/g,''))||!clean.provider||(clean.provider!=='Other / Not sure yet'&&!clean.plan)))return null;
 if(clean.form_type==='contact'&&(!clean.subject||!clean.message))return null;
 return clean;
}
