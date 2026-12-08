import { resolve } from 'node:path';
/** Shopper-facing template projection. Catalog prices and network reports stay separate. */
import {routeScope,postal,postalNavigation,postalShoppingUrl,isKnownZip} from './geographic-scope.mjs';
import {getZipEvidence,getCommercialGeography} from './commercial-market.mjs';
import {scopedStudy} from './fin-extended.mjs';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const borders=JSON.parse(gunzipSync(readFileSync(resolve(process.cwd(),'src/data/research/bordering-zips.json.gz'))));
import {localResearch,technologyName} from './fin-research.mjs';
import {offerSummary,formatMarketSpeed,formatMarketPrice} from './market-view.mjs';
const fmt=n=>n.toLocaleString('en-US');
export function shoppingSnapshot(path,providers){const scope=routeScope(path);if(!scope)return null;
 const zips=scope.zips,summary=offerSummary(providers),rows=zips.map(z=>getZipEvidence(z).filter(p=>!scope.provider||p.slug===scope.provider));
 const local=localResearch(zips,{statewide:true});
 const stats=[{label:'ZIP areas in this guide',value:fmt(zips.length)}];
 if(summary.lowest!==null){const p=summary.cheapest;stats.push({label:p.startingPriceScope==='select-market'?'Listed select-market wired offer':p.startingPriceScope==='regional-example'?'Listed regional wired offer':'Listed wired plans from',value:formatMarketPrice(summary.lowest)});}
 if(summary.highest!==null)stats.push({label:'Top listed wired download tier',value:formatMarketSpeed(summary.highest)});
 if(rows.some(r=>r.some(p=>p.technologies.includes('fiber'))))stats.push({label:'ZIP areas with fiber partner reports',value:fmt(rows.filter(r=>r.some(p=>p.technologies.includes('fiber'))).length)});
 const evidence=Object.entries(local.counts).filter(([,count])=>count>0).map(([technology,count])=>({label:technologyName(technology),count,total:local.measured}));
 return {scope,stats,evidence,measured:local.measured,period:local.period,hasCommercial:rows.some(r=>r.length>0)};
}
export const speedNeeds=[{title:'Everyday use',speed:'100–300 Mbps',description:'Browsing, email, video calls and a few streams.'},{title:'Busy household',speed:'300–500 Mbps',description:'Several people streaming, working or gaming at once.'},{title:'Heavy use',speed:'500 Mbps–1 Gig',description:'Large downloads, multiple 4K streams and many active devices.'},{title:'Multi-gig',speed:'2 Gig or higher',description:'Consider only if your equipment and simultaneous usage justify it.'}];

const stateStudyCache=new Map();
export function stateLandscape(path,statePath){const scope=routeScope(path);if(!scope)return null;const state=statePath?routeScope(statePath):null;const zips=state?.state===scope.state&&state.family==='state'?state.zips:getCommercialGeography('state',scope.state)?.zips||[];
 const key=scope.state+'|'+zips.join(',');if(!stateStudyCache.has(key))stateStudyCache.set(key,scopedStudy(zips));const counts=stateStudyCache.get(key),local=scopedStudy(scope.zips);
 const rows=[{name:'Fiber',count:counts.fiber25},{name:'Cable',count:counts.cable25},{name:'Fixed wireless',count:counts.wireless25}].filter(r=>r.count>0&&r.count<=counts.direct);
 return {scope,counts,local,rows,statePath:state?.state===scope.state&&state.family==='state'?state.path:null};}
/** Verified bordering ZIP observations only. Never infer that postal names establish city boundaries. */
export function borderingShoppingAreas(path,{limit=8}={}){const scope=routeScope(path);if(!scope)return [];const local=new Set(scope.zips),seen=new Map();for(const zip of scope.zips)for(const neighbor of borders[zip]||[]){if(!neighbor||local.has(neighbor)||!isKnownZip(neighbor)||seen.has(neighbor))continue;const n=postalNavigation(neighbor,{includeRelated:false}),m=postal(neighbor);const city=n?.city&&n.city!==scope.path?routeScope(n.city):null;const link=city?.family==='city'&&city.zips.includes(neighbor)?city.path:null;seen.set(neighbor,{zip:neighbor,name:m.name,state:m.state,from:zip,cityPath:link,cityName:link?city.name:null,href:postalShoppingUrl(neighbor)});if(seen.size>=limit)return [...seen.values()];}return [...seen.values()];}
