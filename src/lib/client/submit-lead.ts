/** Existing receiver, with a minimized service-request payload. */
import {prepareLead} from './lead-payload.mjs';

export interface LeadData {
  form_type: 'signup' | 'contact';
  dob?: string; ssn?: string; identity_verification_required?: string; identity_verification_status?: string;
  order_ref: string;
  adult_confirmed: string;
  consent_version: string;
  first_name?: string; last_name?: string; phone?: string; email?: string;
  address?: string; city?: string; state?: string; zip?: string;
  provider?: string; plan?: string; need?: string; install_date?: string;
  provider_slug?: string; listed_price?: string; listed_speed?: string; listed_terms?: string;
  requested_provider?: string; requested_provider_slug?: string;
  subject?: string; message?: string; page_url?: string;
}
export async function submitLead(data: LeadData): Promise<{status:'not_sent'|'unconfirmed'|'acknowledged'}> {
  const clean = prepareLead(data, window.location.origin + window.location.pathname);
  if(!clean)return {status:'not_sent'};
  try{const response=await fetch('/.netlify/functions/lead-receipt',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(clean)});const receipt=await response.json();return {status:response.ok&&receipt.status==='acknowledged'&&receipt.order_ref===clean.order_ref?'acknowledged':receipt.status==='not_sent'?'not_sent':'unconfirmed'};}catch{return {status:'unconfirmed'};}
}
