/** National directory and comparisons are derived from authorized ZIP evidence, not blanket availability. */
import {getCommercialProviders,getZipMarket,getZipEvidence,listZipCodes,getCheckoutCatalog,getNationalAdvertisedMarket} from './commercial-market.mjs';
import {getRouteRecord} from './geographic-routes.mjs';
import {postal} from './geographic-scope.mjs';
import {listTemplatePaths,listStateTemplatePaths,getTemplateMarket} from './template-market.mjs';
const ids=getCommercialProviders();
const nationalGuides=new Map(getNationalAdvertisedMarket().map(p=>[p.slug,p]));
const slugSet=new Set(ids.map(p=>p.slug));
const footprints=new Map(ids.map(p=>[p.slug,{zips:new Set(),states:new Map(),types:new Set(),offers:new Map()}]));
for(const zip of listZipCodes()){
 const m=postal(zip);for(const p of m.commercial){const f=footprints.get(p.slug);f.zips.add(zip);const count=f.states.get(m.state)||0;f.states.set(m.state,count+1);for(const t of p.technologies)f.types.add(t);}
}
const routeIndex=new Map(ids.map(p=>[p.slug,{city:[],state:[]}]))
for(const family of ['provider-city','provider-state'])for(const path of listTemplatePaths(family)){const r=getRouteRecord(path);if(routeIndex.has(r.provider))routeIndex.get(r.provider)[family==='provider-city'?'city':'state'].push({path,name:r.name,state:r.state});}
export function nationalProvider(slug){const p=ids.find(p=>p.slug===slug);if(!p)return null;const f=footprints.get(slug),r=routeIndex.get(slug);return {...structuredClone(nationalGuides.get(slug)),technologies:[...f.types],zipCount:f.zips.size,stateCounts:[...f.states].map(([state,zipCount])=>({state,zipCount})).sort((a,b)=>a.state.localeCompare(b.state)),stateLinks:r.state,cityLinks:r.city,availabilityNote:'Compare plans and request service for your address.',checkout:{provider:slug,plan:null}};}
export function nationalProviders(){return ids.map(p=>nationalProvider(p.slug));}
export function stateDirectory(){return listTemplatePaths('state').map(path=>({path,state:getRouteRecord(path).state}));}
const alias=s=>s==='t-mobile-fiber'?'tmobile-fiber':s==='verizon'?'verizon-fios':s;
export function comparison(path){const r=getRouteRecord(path);if(r?.family!=='comparison'||!listTemplatePaths('comparison').includes(path))return null;const pair=r.identity.split('|').map(alias);if(pair.length!==2||pair.some(s=>!slugSet.has(s)))throw Error('Unknown comparison identity: '+path);const a=footprints.get(pair[0]),b=footprints.get(pair[1]);const commonZips=[...a.zips].filter(z=>b.zips.has(z));const shared=new Map();for(const z of commonZips){const st=postal(z).state;shared.set(st,(shared.get(st)||0)+1);}return {path,providers:pair.map(nationalProvider),commonZips,sharedStates:[...shared].map(([state,zipCount])=>({state,zipCount})).sort((a,b)=>b.zipCount-a.zipCount)};}
export function comparisonDirectory(){return listTemplatePaths('comparison').map(path=>{const c=comparison(path);return {path,name:c.providers.map(p=>p.name).join(' vs. ')};});}
