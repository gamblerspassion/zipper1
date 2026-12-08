/** Phase 5 build-time market projection for the original geographic templates. */
import {getRouteRecord,listRoutePaths} from './geographic-routes.mjs';
import {getPhase5CandidatePaths,getPublicationDisposition,getCandidateNavigationParent,getCandidatePostalNavigation} from './phase3-dispositions.mjs';
import {getAssociatedMarket,getCheckoutSelection} from './commercial-market.mjs';
import {routeScope,postalNavigation,postalShoppingUrl} from './geographic-scope.mjs';
import {recoveredCityScope,listRecoveredCityPaths} from './recovered-city-shopping.mjs';
import {recoveredNeighborhoodScope,listRecoveredNeighborhoodPaths,isRecoveredNeighborhood} from './recovered-neighborhood-shopping.mjs';
const byParent=new Map(),byFamily=new Map(),byState=new Map();
const allCandidates=[...getPhase5CandidatePaths(),...listRecoveredNeighborhoodPaths()];
const candidateSet=new Set(allCandidates);
const routeByPath=new Map();
for(const path of allCandidates){
 const row=getRouteRecord(path);routeByPath.set(path,row);
 const family=byFamily.get(row.family)||[];family.push(path);byFamily.set(row.family,family);
 const state=byState.get(row.state)||[];state.push(path);byState.set(row.state,state);
 const parent=getRouteRecord(path).parent;
 if(parent){const list=byParent.get(parent)||[];list.push(path);byParent.set(parent,list);}
}
const locationFamilies=new Set(['city','neighborhood','zip','state','provider-city','provider-state']);
const label=r=>r.family==='zip'?`ZIP ${r.market} — ${r.name}`:r.name||r.market;
function link(path){const r=getRouteRecord(path);return r?{path,label:label(r),family:r.family}:null;}
export function listTemplatePaths(family){return [...(family?byFamily.get(family)||[]:allCandidates)];}
export function listStateTemplatePaths(state,family){return (byState.get(state)||[]).filter(p=>!family||routeByPath.get(p).family===family);}
const recoveredCitiesByState=new Map();
for(const p of listRecoveredCityPaths()){const s=recoveredCityScope(p),group=recoveredCitiesByState.get(s.state)||[];group.push(p);recoveredCitiesByState.set(s.state,group);}
/** Complete accessible city directory; the original commercial candidate set stays unchanged. */
export function listStateShoppingCityPaths(state){return [...listStateTemplatePaths(state,'city'),...(recoveredCitiesByState.get(state)||[])];}
export function isTemplatePath(path){return candidateSet.has(path);}
export function getTemplateMarket(path){
 const recovered=recoveredCityScope(path);
 if(recovered){const m=getAssociatedMarket(recovered.name,recovered.state,recovered.zips);return {path,family:'city',name:m.name,state:m.state,providers:m.providers,zipCodes:m.zips,scope:'Reported service in associated postal ZIP areas, not a municipal coverage estimate.',availabilityNote:m.availabilityNote,parent:link(recovered.parent),children:[],zipLinks:m.zips.map(zip=>({zip,path:postalShoppingUrl(zip),lookup:postalNavigation(zip,{includeRelated:false}).lookup}))};}
 const route=getRouteRecord(path),d=getPublicationDisposition(path);
 if(!route||(d?.decision!=='TEMPLATE_CANDIDATE'&&!isRecoveredNeighborhood(path))||!locationFamilies.has(route.family))return null;
 const {family,market,state,provider}=route;
 const geography=routeScope(path);if(!geography||geography.state!==state)return null;
 const value=getAssociatedMarket(geography.name,geography.state,geography.orderedZips);
 if(value.zips.length!==geography.zips.length)throw Error('Geographic projection mismatch '+path);
 let providers=provider?value.providers.filter(p=>p.slug===provider):value.providers;
 // Fail closed rather than fall back to a statewide or national catalog.
 if(provider&&!providers.length)return null;
 for(const p of providers){if(!getCheckoutSelection(p.slug,null))throw Error('Unknown checkout provider');for(const o of p.offers)if(!getCheckoutSelection(p.slug,o.name))throw Error('Unknown checkout plan');}
 const parent=getCandidateNavigationParent(path);
 const children=(byParent.get(path)||[]).filter(u=>getPublicationDisposition(u)?.decision==='TEMPLATE_CANDIDATE'||isRecoveredNeighborhood(u)).map(link);
 const scope=family==='neighborhood'?'Providers reporting service in associated ZIP areas, not a measured neighborhood coverage percentage.':family==='zip'?'Providers reporting service in this ZIP area.':family==='state'||family==='provider-state'?'Providers reporting service in ZIP areas across this state.':'Providers reporting service in ZIP areas associated with this city.';
 const zipLinks=family==='state'||family==='provider-state'?[]:value.zips.map(zip=>{const nav=postalNavigation(zip,{includeRelated:false});return {zip,path:postalShoppingUrl(zip),lookup:nav.lookup};});
 return {path,family,name:value.name,state:value.state,providers,zipCodes:value.zips,scope,availabilityNote:value.availabilityNote,parent:parent?link(parent):null,children,zipLinks};
}
