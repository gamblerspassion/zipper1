import {expandCardInputs} from '../research-card-inputs.mjs';
const cache=new Map();
export async function loadCardResearch(zip,fetcher=fetch){
 if(typeof zip!=='string'||!/^\d{5}$/.test(zip))return null;
 const key=zip.slice(0,3);
 let p=cache.get(key);
 if(!p){
  p=fetcher('/data/markets/research-cards-'+key+'.json').then(r=>{if(r.status===404)return {};if(!r.ok)throw Error('Provider research unavailable');return r.json();}).catch(e=>{if(cache.get(key)===p)cache.delete(key);throw e;});
  cache.set(key,p);if(cache.size>16)cache.delete(cache.keys().next().value);
 }
 const row=(await p)[zip];return row?expandCardInputs(row):null;
}
