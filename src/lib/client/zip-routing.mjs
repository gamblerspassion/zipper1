/** Separate shopping navigation from address qualification. No address is ever serialized to a URL. */
import {zipFromInput,rememberServiceQuery} from './service-location.mjs';
export const bareZip=value=>{const s=String(value??'').trim();return /^\d{5}(?:-\d{4})?$/.test(s)?s.slice(0,5):null;};
export const zipResultsUrl=zip=>'/zip-results/?zip='+encodeURIComponent(zip);
export const addressCheckUrl=zip=>'/check-availability?zip='+encodeURIComponent(zip);
/** Replace stale location parameters without putting street or place input in the URL. */
export function updatedAddressSearchUrl(path,search,hash,query){const params=new URLSearchParams(search);params.delete('addr');params.delete('place');params.delete('zip');const zip=zipFromInput(query);if(zip)params.set('zip',zip);return path+(params.size?'?'+params.toString():'')+(hash||'');}
export function guideZipUrl(path,zip){return typeof path==='string'&&/^\/internet-providers\/[a-z0-9/-]+$/.test(path)&&!path.includes('//')?path+'/?zip='+encodeURIComponent(zip):zipResultsUrl(zip);}
export function classifySearch(query,mode='shopping'){const text=String(query??'').trim(),zip=zipFromInput(text);if(!text)return {kind:'empty',zip:null};if(zip)return {kind:mode==='address'||!bareZip(text)?'address':'zip',zip};if(/^\d/.test(text))return {kind:'missing-zip',zip:null};return {kind:'place',zip:null};}
/** Prefer a unique published named area. An associated ZIP is not a street-level neighborhood determination. */
export function preferredGuide(n){
 if(!n)return null;
 const neighborhoods=(n.neighborhoods||[]).filter(p=>p.preferred!==false),cities=(n.cities||[]).filter(c=>!c.recovered),recovered=(n.cities||[]).filter(c=>c.recovered&&!c.finalExpansion),lateCities=(n.cities||[]).filter(c=>c.finalExpansion),lateAreas=(n.neighborhoods||[]).filter(a=>a.finalExpansion&&a.verified),detail=n.detailFallbackOnly?null:n.detail;
 const late=()=>lateAreas.length===1?lateAreas[0].path:lateCities.length===1?lateCities[0].path:n.detailFallbackOnly?n.detail:null;
 if(neighborhoods.length===1)return neighborhoods[0].path;
 const name=String(n.name??'').trim().toLowerCase(),named=cities.filter(c=>String(c.name??'').trim().toLowerCase()===name);
 const city=(n.city&&cities.some(c=>c.path===n.city)?n.city:null)||(named.length===1?named[0].path:null)||(cities.length===1?cities[0].path:null);
 // When a ZIP spans named areas, the city is the neutral destination with a visible chooser.
 if(neighborhoods.length>1)return city||detail||(recovered.length===1?recovered[0].path:null)||late();
 return detail||city||(recovered.length===1?recovered[0].path:null)||late();
}
export function scopedServiceZip(value,allowed){const z=bareZip(value);return z&&String(value).trim()===z&&(Array.isArray(allowed)?allowed:String(allowed||'').split(',')).includes(z)?z:null;}
export async function shoppingDestination(zip,load){if(!/^\d{5}$/.test(zip))return null;try{const data=await load('geography-'+zip.slice(0,3)+'.json');const id=data?.preferred?.[zip];if(Number.isInteger(id)&&data.rows?.[zip]?.includes(id)){const p=data.places?.[id];if(p&&['zip','city','neighborhood'].includes(p[2]))return guideZipUrl(p[0],zip);}}catch{}return zipResultsUrl(zip);}
/** Use this on general shopping forms only; the address checker retains its original result workflow. */
export async function submitZipSearch(query,{mode='shopping',load,store}={}){const intent=classifySearch(query,mode);if(!intent.zip)return {...intent,url:null};rememberServiceQuery(query,{store,preserveSameZip:mode==='exact-shopping'&&intent.kind==='zip'});return {...intent,url:intent.kind==='address'?addressCheckUrl(intent.zip):await shoppingDestination(intent.zip,load)};}
