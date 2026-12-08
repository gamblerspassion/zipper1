/** Build-time route registry. Internal evidence is not browser data or a live sitemap. */
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {resolve} from 'node:path';
import {addIndependentZipRoutes,supplementalStateRecord} from './recovered-independent-zips.mjs';
import {recoveredCityRecord} from './recovered-city-shopping.mjs';
const load = name => {let bytes;try{bytes=readFileSync(resolve(process.cwd(),'src/data/geography',name));}catch(e){if(e.code!=='ENOENT')throw e;bytes=readFileSync(new URL('../data/geography/'+name,import.meta.url));}return JSON.parse(gunzipSync(bytes));};
const registry=load('route-manifest.json.gz');
const postal=load('postal-roles.json.gz');
const commercial=JSON.parse(gunzipSync(readFileSync(resolve(process.cwd(),'src/data/commercial/market-input.json.gz'))));
addIndependentZipRoutes(registry,postal,commercial);
const normalize = path => typeof path==='string' ? (path.replace(/\/+$/,'')||'/') : '';
const children=new Map();
for(const [path,row] of Object.entries(registry))if(row.parent){if(!children.has(row.parent))children.set(row.parent,[]);children.get(row.parent).push(path);}
export function getRouteRecord(path){const key=normalize(path);return Object.hasOwn(registry,key)?structuredClone(registry[key]):recoveredCityRecord(key)||supplementalStateRecord(key);}
export function listRoutePaths(family){return Object.keys(registry).filter(path=>!family||registry[path].family===family);}
export function listChildPaths(path,{includeReview=false}={}){return (children.get(normalize(path))||[]).filter(p=>includeReview||registry[p].status==='STAGED');}
export function getPostalRole(zip){return typeof zip==='string'&&Object.hasOwn(postal,zip)?structuredClone(postal[zip]):null;}
export function listPostalCodes(){return Object.keys(postal);}
// Only proposed static paths; no release approval implied. Pages with holds are explicitly retained for review.
export function getStagedPaths(family){return listRoutePaths(family).filter(path=>registry[path].status==='STAGED');}
export function getReviewPaths(family){return listRoutePaths(family).filter(path=>registry[path].status==='REVIEW');}
let legacy;
export function getLegacyDisposition(path){legacy??=load('legacy-dispositions.json.gz');const key=normalize(path);return Object.hasOwn(legacy,key)?structuredClone(legacy[key]):null;}
export function listLegacyPaths(){legacy??=load('legacy-dispositions.json.gz');return Object.keys(legacy);}
// Navigation uses only staged targets. Review records remain retrievable for correction.
export function getNavigationParent(path){let parent=getRouteRecord(path)?.parent;while(parent){const row=registry[parent]||supplementalStateRecord(parent);if(!row)return null;if(row.status==='STAGED')return parent;parent=row.parent;}return null;}
export function getPostalNavigation(zip){const role=getPostalRole(zip);if(!role)return null;return {lookup:true,destination:registry[role.destination]?.status==='STAGED'?role.destination:null,related:role.related.filter(p=>registry[p]?.status==='STAGED')};}
