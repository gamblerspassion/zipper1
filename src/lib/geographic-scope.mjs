/** Build-time unified geographic context. No retail eligibility inferred from FIN reporting. */
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {preferredGuide,guideZipUrl,zipResultsUrl} from './client/zip-routing.mjs';
import {getRouteRecord,getPostalRole} from './geographic-routes.mjs';
import {getPhase5CandidatePaths,getPublicationDisposition,isFinalTargetExpansion} from './phase3-dispositions.mjs';
import {getPostalIdentity,getZipEvidence,listZipCodes,getCommercialGeography} from './commercial-market.mjs';
import {getSupplementalMask} from './supplemental-market.mjs';
import {listSupplementalExpansionPaths,getSupplementalExpansionFamily,supplementalGeography} from './supplemental-local.mjs';
import {historicalLocationScope} from './historical-location-guides.mjs';
import {recoveredCityScope,recoveredCityForZip} from './recovered-city-shopping.mjs';
import {recoveredNeighborhoodScope,listRecoveredNeighborhoodPaths,isRecoveredNeighborhood} from './recovered-neighborhood-shopping.mjs';
const families=new Set(['city','neighborhood','zip','state','provider-city','provider-state']);
export const stateFamily=f=>f==='state'||f==='provider-state';
const normalize=p=>typeof p==='string'&&p.startsWith('/')&&!/[?#\\\s]/.test(p)?p.replace(/\/+$/,''):null;
const known=new Set(listZipCodes());
const alternateNeighborhoods=new Set(JSON.parse(readFileSync(resolve('src/data/geography/metadata-neighborhood-aliases.json'),'utf8')).map(x=>x.alternate));
const verifiedNeighborhoods=JSON.parse(readFileSync(resolve('src/data/geography/verified-neighborhood-overlap.json'),'utf8')).verified;
const verifiedScope=(scope)=>{const proof=verifiedNeighborhoods[scope.identity];return !!proof&&proof[0]===scope.name&&proof[1]===scope.state&&clean(proof[2]).join(',')===scope.zips.join(',');};
export const isKnownZip=zip=>known.has(zip);
export const clean=zips=>[...new Set(zips)].sort();
const zipMeta=new Map();
export function postal(zip){if(!known.has(zip))return null;if(!zipMeta.has(zip)){const m=getPostalIdentity(zip);zipMeta.set(zip,{name:m.name,state:m.state,commercial:getZipEvidence(zip),supplementalMask:getSupplementalMask(zip)});}return zipMeta.get(zip);}
export function exactLookupUrl(zip){return known.has(zip)?'/check-availability?zip='+zip:null;}
export function postalShoppingUrl(zip){const n=postalNavigation(zip);return n?guideZipUrl(preferredGuide(n),zip):zipResultsUrl(zip);}
// Geographic destination and address qualification are deliberately different actions.
export function postalNavigation(zip,{includeRelated=true}={}){const row=postal(zip);if(!row)return null;const role=getPostalRole(zip);const raw=role?.destination;const dest=raw&&getPublicationDisposition(raw)?.decision==='TEMPLATE_CANDIDATE'?getRouteRecord(raw):null;
 const detail=dest?.family==='zip'&&dest.market===zip?raw:null;
 const related=(includeRelated?browseIndex().get(zip):null)||{cities:[],neighborhoods:[]};
 return {zip,name:row.name,state:row.state,lookup:exactLookupUrl(zip),detail,city:dest?.family==='city'?raw:null,role:role?.role||'POSTAL_LOOKUP_ONLY',detailFallbackOnly:!!detail&&isFinalTargetExpansion(detail),cities:related.cities,neighborhoods:related.neighborhoods};
}
export function routeScope(path){const p=normalize(path);if(!p)return null;
 const recovered=recoveredCityScope(p)||recoveredNeighborhoodScope(p);if(recovered)return recovered;
 const expansion=getSupplementalExpansionFamily(p);if(families.has(expansion)){const c=supplementalGeography(p);const zips=c.zips;return {path:p,family:c.family,name:c.name,state:c.st,provider:c.slug||null,zips:clean(zips),orderedZips:[...new Set(zips)],origin:'supplemental',parent:c.generalPath===p?(c.statePath===p?null:c.statePath):c.generalPath};}
 const r=getRouteRecord(p);if(r&&families.has(r.family)&&getPublicationDisposition(p)?.decision==='TEMPLATE_CANDIDATE'){
 const m=getCommercialGeography(r.family,stateFamily(r.family)?r.state:r.market);
 if(!m)throw Error('Missing geographic source: '+p);
 return {path:p,family:r.family,name:m.name,state:r.state,provider:r.provider||null,zips:clean(m.zips),orderedZips:[...m.zips],origin:'original',parent:r.parent||null,identity:r.identity};}
 const h=historicalLocationScope(p);if(h)return {path:p,family:'historical-location',name:h.name,state:h.state,provider:null,zips:clean(h.zips),orderedZips:[...h.zips],origin:'historical',parent:null,missingPostalCount:h.missingPostalCount};return null;
}
// Reverse association index: every approved named area is discoverable, but ZIP alone cannot choose a neighborhood.
let reverse;
export function browseIndex(){if(reverse)return reverse;reverse=new Map();
 const paths=[...getPhase5CandidatePaths('city'),...getPhase5CandidatePaths('neighborhood'),...listRecoveredNeighborhoodPaths(),...listSupplementalExpansionPaths().filter(p=>getSupplementalExpansionFamily(p)==='city')];
 for(const p of new Set(paths)){const scope=routeScope(p);if(!scope)continue;const kind=scope.family==='city'?'cities':'neighborhoods';for(const z of scope.zips){if(postal(z)?.state!==scope.state)throw Error('Invalid browse association '+p+' '+z);const row=reverse.get(z)||{cities:[],neighborhoods:[]};const parent=scope.parent&&getRouteRecord(scope.parent);row[kind].push({path:p,name:scope.name,parent:scope.parent,parentName:parent?.name||null,...(kind==='neighborhoods'?{verified:verifiedScope(scope),preferred:!alternateNeighborhoods.has(p)&&!isRecoveredNeighborhood(p)&&!isFinalTargetExpansion(p),finalExpansion:isFinalTargetExpansion(p)}:isFinalTargetExpansion(p)?{recovered:true,finalExpansion:true}:{})});reverse.set(z,row);}}
 for(const z of known){const c=recoveredCityForZip(z);if(!c)continue;const row=reverse.get(z)||{cities:[],neighborhoods:[]};row.cities.push({path:c.path,name:c.name,parent:c.parent,parentName:null,recovered:true});reverse.set(z,row);}
 for(const row of reverse.values())for(const kind of ['cities','neighborhoods'])row[kind].sort((a,b)=>a.name.localeCompare(b.name)||a.path.localeCompare(b.path));return reverse;}
