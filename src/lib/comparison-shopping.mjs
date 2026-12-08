/** Use the existing catalog and exact common ZIP set. No new commercial eligibility. */
import {postal,postalShoppingUrl} from './geographic-scope.mjs';
import {formatMarketPrice,formatMarketSpeed} from './market-view.mjs';
export const listedPrice=value=>formatMarketPrice(value);
export const listedSpeed=value=>typeof value==='number'&&Number.isFinite(value)&&value>0?formatMarketSpeed(value):'Confirm speed';
export function priceScopeLabel(scope){return scope==='select-market'?'Select-market offer':scope==='regional-example'?'Regional example':'Listed offer';}
export function comparisonZipExamples(c,limit=8){
 const byState=new Map();for(const zip of [...new Set(c.commonZips)].sort()){const p=postal(zip);if(!p||!c.providers.every(v=>p.commercial.some(r=>r.slug===v.slug)))throw Error('Invalid comparison ZIP '+zip);if(!byState.has(p.state))byState.set(p.state,[]);byState.get(p.state).push({zip,name:p.name,state:p.state,href:postalShoppingUrl(zip)});}
 const groups=[...byState.values()].sort((a,b)=>b.length-a.length||a[0].state.localeCompare(b[0].state));const out=[];for(let i=0;out.length<limit&&groups.some(g=>g.length>i);i++)for(const g of groups){if(g[i])out.push(g[i]);if(out.length>=limit)break;}return out;
}
export function providerLocalZipExamples(c,limit=8){const slug=c.r.provider;if(!slug)return [];return c.zipRows.filter(row=>row.providers.some(p=>p.slug===slug)).slice(0,limit).map(row=>({zip:row.zip,href:postalShoppingUrl(row.zip),address:'/check-availability?zip='+row.zip}));}
