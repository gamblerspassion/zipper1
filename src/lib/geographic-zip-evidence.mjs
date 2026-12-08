/** Build-time exact ZIP evidence. No retail offer or neighborhood percentage inference. */
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {postalShoppingUrl,isKnownZip} from './geographic-scope.mjs';
import {guideZipUrl} from './client/zip-routing.mjs';
const cache=new Map();
const valid=z=>typeof z==='string'&&/^\d{5}$/.test(z);
const finite=Number.isFinite;
export function exactZipEvidence(zip){
 if(!valid(zip)||!isKnownZip(zip))return null;
 const prefix=zip.slice(0,3);let shard=cache.get(prefix);
 if(!shard){try{shard=JSON.parse(readFileSync(resolve('public/data/fin-research/zip-'+prefix+'.json'),'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;shard={};}cache.set(prefix,shard);if(cache.size>48)cache.delete(cache.keys().next().value);}
 const row=shard[zip];if(!row||row.basis!=='2020_CENSUS_ZCTA')return null;
 const network=row.network.filter(n=>n[7]==='2025-12-31'&&finite(n[4])&&n[4]>=0&&n[4]<=100&&finite(n[5])&&finite(n[6])&&n[6]>0&&n[5]>=0&&n[5]<=n[6]);
 const speed=row.speed.filter(s=>finite(s[3])&&s[3]>0&&String(s[8]).includes('2025-12')).sort((a,b)=>b[3]-a[3]);
 const border=row.border.filter(b=>valid(b[0])&&isKnownZip(b[0]));
 return {zip,network,speed,border,qualification:row.qualification||[],qualificationVariants:row.qualificationVariants||[]};
}
export function geographicZipEvidence(scope){
 if(!scope||scope.provider||!['city','neighborhood','zip'].includes(scope.family))return null;
 const rows=[];let primary=null;
 for(const zip of [...new Set(scope.orderedZips||scope.zips)]){
  if(!scope.zips.includes(zip)||!isKnownZip(zip))throw Error('Invalid geographic ZIP evidence scope: '+zip);
  const record=exactZipEvidence(zip);
  if(record&&!primary)primary=record;
  const leading=t=>record?.network.filter(n=>n[3]===t).sort((a,b)=>b[4]-a[4])[0]||null;
  rows.push({zip,url:guideZipUrl(scope.path,zip),fiber:leading('fiber'),cable:leading('cable'),wireless:leading('fixed_wireless'),fastest:record?.speed[0]||null,direct:!!record});
 }
 return {rows,primary,direct:rows.filter(r=>r.direct).length};
}
export const relatedZipUrl=zip=>postalShoppingUrl(zip);
