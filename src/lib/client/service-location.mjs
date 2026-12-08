/** First-party, tab-scoped service location. Never put a street address in a URL, analytics or network lookup. */
const KEY='i4a.serviceLocation.v1', TTL=30*60*1000;
const validZip=z=>typeof z==='string'&&/^\d{5}$/.test(z);
export const zipFromInput=value=>{const s=String(value??'').trim();return /^\d{5}(?:-\d{4})?$/.test(s)?s.slice(0,5):s.match(/(?:^|[ ,])([0-9]{5})(?:-\d{4})?\s*$/)?.[1]??null;};
export function parseServiceQuery(query){const text=String(query??'').trim(),zip=zipFromInput(text);if(!zip)return null;
 const withoutZip=text.replace(/(?:^|[ ,])\d{5}(?:-\d{4})?\s*$/,'').trim();
 // Do not turn a named city into a street, or claim to parse unstructured addresses.
 const address=/^\d+\s+\S/.test(withoutZip)&&withoutZip.length<=250?withoutZip:null;
 const street=address&&address.includes(',')?address.split(',')[0].trim():null;
 return {zip,address,street};}
function storage(){try{return globalThis.sessionStorage;}catch{return null;}}
export function readServiceLocation(store=storage(),now=Date.now()){try{const x=JSON.parse(store?.getItem(KEY)||'null');if(!x||!validZip(x.zip)||!Number.isFinite(x.time)||x.time>now||now-x.time>TTL){store?.removeItem(KEY);return null;}return {zip:x.zip,address:typeof x.address==='string'?x.address.slice(0,250):null,street:typeof x.street==='string'?x.street.slice(0,250):null,time:x.time};}catch{return null;}}
export function rememberServiceQuery(query,{preserveSameZip=false,store=storage(),now=Date.now()}={}){const next=parseServiceQuery(query);try{if(!next){store?.removeItem(KEY);return null;}const old=preserveSameZip&&!next.address?readServiceLocation(store,now):null;if(old?.zip===next.zip)return old;const record={...next,time:now};store?.setItem(KEY,JSON.stringify(record));return record;}catch{return next;}}
export function serviceLocationForZip(zip,store=storage(),now=Date.now()){const x=readServiceLocation(store,now);return x?.zip===zip?x:null;}
export function clearServiceLocation(store=storage()){try{store?.removeItem(KEY);}catch{}}

export function selectSignupZip(...candidates){return candidates.find(validZip)||null;}
