/** Build-time research and commercial projection over the single verified geographic scope. */
import {routeScope,postal,stateFamily,clean,isKnownZip} from './geographic-scope.mjs';
import {getCommercialProviders,listZipCodes} from './commercial-market.mjs';
import {getSupplementalMarket} from './supplemental-market.mjs';
import {localResearch} from './fin-research.mjs';
import {providerResearch,providerReportedZips} from './fin-editorial.mjs';
import {scopedStudy,providerSpeedExamples,nationalStudy} from './fin-extended.mjs';
import {selectPageResearch} from './fin-page-selection.mjs';
export {routeScope,postalNavigation,browseIndex,exactLookupUrl} from './geographic-scope.mjs';
const names=new Map(getCommercialProviders().map(p=>[p.slug,p.name]));
// Cache only the all-ZIP, geography-independent aggregate; page examples retain route identity.
const aggregateCache=new Map(),cacheLimit=128;
export function aggregatePostalScope(zips){const list=clean(zips);if(list.some(z=>!isKnownZip(z)))throw Error('Unknown postal scope');const key=list.join(',');if(aggregateCache.has(key)){const value=aggregateCache.get(key);aggregateCache.delete(key);aggregateCache.set(key,value);return value;}
 const local=localResearch(list,{statewide:true}), study=scopedStudy(list), wired=new Map();let positive=0,multiple=0;
 for(const zip of list){const row=postal(zip);if(row.commercial.length)positive++;if(row.commercial.length>1)multiple++;for(const p of row.commercial){const item=wired.get(p.slug)||{slug:p.slug,name:names.get(p.slug),zipCount:0,fiberZips:0,cableZips:0};item.zipCount++;item.fiberZips+=Number(p.technologies.includes('fiber'));item.cableZips+=Number(p.technologies.includes('cable'));wired.set(p.slug,item);}}
 const result={total:list.length,network:{...local,thresholds:study},commercial:{positive,multiple,providers:[...wired.values()],supplemental:getSupplementalMarket(list).map(p=>p.slug)}};
 aggregateCache.set(key,result);if(aggregateCache.size>cacheLimit)aggregateCache.delete(aggregateCache.keys().next().value);return result;
}
export function geographicIntelligence(path,{excludeKinds=[],excludeTopics=[]}={}){const scope=routeScope(path);if(!scope)return null;if(scope.zips.some(z=>postal(z)?.state!==scope.state))throw Error('Cross-state or missing postal association: '+path);
 const statewide=stateFamily(scope.family), aggregate=aggregatePostalScope(scope.zips), provider=scope.provider;
 const selection=selectPageResearch(scope,{statewide,excludeKinds,excludeTopics});
 return {scope,aggregate,statewide,networkPresentation:statewide?aggregate.network:localResearch(scope.zips),...selection,providerNetwork:provider?providerResearch(scope.zips,provider,{statewide}):null,providerSpeeds:provider?providerSpeedExamples(scope.zips,provider,{statewide}):null};
}

const nationalZips=listZipCodes(), nationalProviderCache=new Map();let nationalAggregate;
export function nationalIntelligence(){nationalAggregate??=aggregatePostalScope(nationalZips);return {aggregate:nationalAggregate,study:nationalStudy()};}
export function nationalProviderIntelligence(slug){if(nationalProviderCache.has(slug))return nationalProviderCache.get(slug);const zips=providerReportedZips(slug).filter(isKnownZip),stateCounts=new Map();for(const z of zips){const st=postal(z).state;stateCounts.set(st,(stateCounts.get(st)||0)+1);}const result={slug,reporting:providerResearch(nationalZips,slug,{statewide:true}),speed:providerSpeedExamples(nationalZips,slug,{statewide:true}),stateCounts:[...stateCounts].sort(([a],[b])=>a.localeCompare(b)).map(([state,count])=>({state,count}))};nationalProviderCache.set(slug,result);return result;}
export function nationalComparisonIntelligence(slugs){const providers=slugs.map(nationalProviderIntelligence);if(providers.length!==2||providers.some(p=>!p.reporting))return {providers,sharedZipCount:null,sharedStates:[]};const other=new Set(providerReportedZips(slugs[1])),shared=providerReportedZips(slugs[0]).filter(z=>isKnownZip(z)&&other.has(z)),states=new Map();for(const z of shared){const st=postal(z).state;states.set(st,(states.get(st)||0)+1);}return {providers,sharedZipCount:shared.length,sharedStates:[...states].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(([state,count])=>({state,count}))};}
