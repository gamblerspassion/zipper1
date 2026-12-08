/** Preserve one submission to the existing receiver. An opaque response is not a receipt. */
export async function deliverLead(url,payload,{acknowledgement=false,fetcher=fetch}={}){
 if(!url||!/^https:\/\//i.test(url))return {status:'not_sent'};
 try{
  const response=await fetcher(url,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify(payload),mode:acknowledgement?'cors':'no-cors'});
  if(response.type==='opaque'||!acknowledgement||!response.ok)return {status:'unconfirmed'};
  const body=await response.json();
  return {status:body?.status==='ok'&&body?.order_ref===payload.order_ref?'acknowledged':'unconfirmed'};
 }catch{return {status:'unconfirmed'};} // May already have reached receiver; never retry automatically.
}
export function escapeReviewText(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
