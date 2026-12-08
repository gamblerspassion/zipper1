/** Confirm the existing receiver's application acknowledgement. Never retry an ambiguous dispatch. */
export async function confirmReceipt(url,payload,fetcher=fetch,options={}){
 const strict=options.requireVersion;
 const token=options.receiverToken;
 if(strict&&(typeof token!=='string'||token.length<32))return {status:'not_sent'};
 let endpoint;
 try{endpoint=new URL(url);if(endpoint.protocol!=='https:'||endpoint.hostname!=='script.google.com'||!/^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint.pathname)||endpoint.username||endpoint.password||endpoint.search||endpoint.hash)throw Error();}
 catch{return {status:'not_sent'};}
 try{
  const response=await fetcher(endpoint.href,{method:'POST',headers:{'Content-Type':'text/plain; charset=utf-8'},body:JSON.stringify(strict?{receiver_token:token,payload}:payload),redirect:'follow',signal:AbortSignal.timeout(20000)});
  if(!response.ok)return {status:'unconfirmed'};
  const body=await response.json();
  // Legacy receiver returns status:ok after appending. Newer versions echo the reference.
  if(body?.status==='ok'&&(strict?(body.version===strict&&body.order_ref===payload.order_ref):(body.order_ref===undefined||body.order_ref===payload.order_ref)))return {status:'acknowledged',order_ref:payload.order_ref};
  if(body?.status==='error'&&['validation_failed','receiver_busy',...(strict?['unauthorized','receiver_not_configured']:[])].includes(body.code))return {status:'not_sent'};
  return {status:'unconfirmed'};
 }catch{return {status:'unconfirmed'};}
}
