/** Internal build-time publication preparation. No route is released by this module. */
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {resolve} from 'node:path';
import {addIndependentZipRoutes,supplementalStateRecord} from './recovered-independent-zips.mjs';
import {finalTargetCloseout} from './final-target-closeout.mjs';
const root=resolve(process.cwd(),'src/data');
const read=(file)=>JSON.parse(readFileSync(resolve(root,file),'utf8'));
const gz=(file)=>JSON.parse(gunzipSync(readFileSync(resolve(root,file))));
const registry=gz('geography/route-manifest.json.gz');
const market=gz('commercial/market-input.json.gz');
const evidence=read('geography/verified-neighborhood-overlap.json');
const legacy=gz('geography/legacy-dispositions.json.gz');
const postal=gz('geography/postal-roles.json.gz');
addIndependentZipRoutes(registry,postal,market);
const dispositions=new Map();
// Phase 8 targeting repair: immutable source holds plus explicitly corroborated decisions.
const target=read('geography/coverage-target-reconciliation.json');
const allowedClear=new Set(['GIG_THRESHOLD_NOT_CORROBORATED','COVERAGE_DISAGREEMENT','PARENT_IDENTITY_REVIEW']);
const normalize=p=>typeof p==='string'?(p.replace(/\/+$/,'')||'/'):'';
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&[...a].sort().every((v,i)=>v===[...b].sort()[i]);
for(const [path,row] of Object.entries(registry)){
  const remaining=new Set(row.holds), resolved=[];
  const decision=target.changes[path];
  if(decision){const [reason,clear,add]=decision;for(const hold of clear){if(!allowedClear.has(hold)||!remaining.has(hold))throw Error('Invalid coverage hold clearance '+path);remaining.delete(hold);resolved.push(reason+':'+hold);}for(const hold of add)remaining.add(hold);}
  const proof=evidence.verified[row.market], area=market.area[row.market];
  if(row.family==='neighborhood'&&remaining.has('POLYGON_SCOPE_NOT_VALIDATED')&&proof&&area&&!area[4]&&proof[0]===row.name&&proof[1]===row.state&&same(proof[2],area[2])&&area[2].length&&area[2].every(z=>market.zip[z]?.[1]===row.state)&&typeof proof[3]==='string'&&proof[3].endsWith('.geojson')){
    remaining.delete('POLYGON_SCOPE_NOT_VALIDATED');resolved.push('ZIP_POLYGON_OVERLAP_CORROBORATED');
  }
  dispositions.set(path,{path,family:row.family,decision:remaining.size?'WITHHOLD_INDEPENDENT_PAGE':'TEMPLATE_CANDIDATE',remaining:[...remaining].sort(),resolved,scope:row.scope,coverage:row.coverage,publicationAuthorized:false});
}
const finalTarget=finalTargetCloseout({registry,market,postal,target,dispositions});
for(const [p,review] of finalTarget){const d=dispositions.get(p);d.resolved.push(...review.previousHolds.map(h=>review.reason+':'+h));d.remaining=[];d.decision='TEMPLATE_CANDIDATE';}
export const listFinalTargetReviews=()=>structuredClone([...finalTarget.values()]);
export const isFinalTargetExpansion=p=>finalTarget.has(normalize(p));
export function getPublicationDisposition(path){const v=dispositions.get(normalize(path));return v?structuredClone(v):null;}
export function getPhase5CandidatePaths(family){return [...dispositions.values()].filter(r=>r.decision==='TEMPLATE_CANDIDATE'&&(!family||r.family===family)).map(r=>r.path);}
export function getWithheldPaths(family){return [...dispositions.values()].filter(r=>r.decision==='WITHHOLD_INDEPENDENT_PAGE'&&(!family||r.family===family)).map(r=>r.path);}
export function getCandidateNavigationParent(path){let p=registry[normalize(path)]?.parent;const seen=new Set();while(p){if(!registry[p]&&supplementalStateRecord(p))return p;if(seen.has(p)||!registry[p])throw new Error('Invalid parent '+p);seen.add(p);if(dispositions.get(p)?.decision==='TEMPLATE_CANDIDATE')return p;p=registry[p].parent;}return null;}
export function getCandidatePostalNavigation(zip){const row=postal[zip];if(!row)return null;const ok=p=>dispositions.get(p)?.decision==='TEMPLATE_CANDIDATE';return {lookup:true,destination:ok(row.destination)?row.destination:null,related:row.related.filter(ok)};}
export function getLegacyPublicationDisposition(path){path=normalize(path);const old=legacy[path];if(!old)return null;const current=dispositions.get(path);const zip=old[0]==='zip'?path.split('/').at(-1):null;const lookup=zip&&/^\d{5}$/.test(zip)&&Object.hasOwn(postal,zip)?zip:null;return {path,family:old[0],decision:current?(current.decision==='TEMPLATE_CANDIDATE'?'PRESERVE_EXACT_TEMPLATE_CANDIDATE':'PRESERVE_EXACT_WITHHELD_REVIEW'):lookup?'PRESERVE_LEGACY_ZIP_LOOKUP_REVIEW':'PRESERVE_LEGACY_IDENTITY_OR_SUPPORT_REVIEW',lookupZip:lookup,originalReference:old[2],knownPositiveClicks:old[4],redirectAuthorized:false,publicationAuthorized:false};}
export function listLegacyPublicationPaths(){return Object.keys(legacy);}
export function getPhase3Summary(){const result={routes:dispositions.size,candidates:0,withheld:0,newlyCorroborated:0,newCandidates:0,legacy:Object.keys(legacy).length,postal:Object.keys(postal).length,remaining:{},families:{},legacyDecisions:{},publicationAuthorized:false,redirectsAuthorized:0};for(const [p,d] of dispositions){const key=d.decision==='TEMPLATE_CANDIDATE'?'candidates':'withheld';result[key]++;(result.families[d.family]??={candidates:0,withheld:0})[key]++;if(d.resolved.includes('ZIP_POLYGON_OVERLAP_CORROBORATED')){result.newlyCorroborated++;if(key==='candidates')result.newCandidates++;}for(const h of d.remaining)result.remaining[h]=(result.remaining[h]??0)+1;}for(const p of Object.keys(legacy)){const d=getLegacyPublicationDisposition(p);result.legacyDecisions[d.decision]=(result.legacyDecisions[d.decision]??0)+1;}return result;}
