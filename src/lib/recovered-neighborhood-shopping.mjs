/** Named-area shopping guides with original associated ZIP evidence; no polygon or index claim. */
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {getRouteRecord} from './geographic-routes.mjs';
import {getPublicationDisposition} from './phase3-dispositions.mjs';
import {getCommercialGeography,getPostalIdentity} from './commercial-market.mjs';
const paths=JSON.parse(readFileSync(resolve('src/data/geography/recovered-neighborhood-shopping.json'),'utf8'));
const set=new Set(paths);if(set.size!==paths.length)throw Error('Duplicate recovered neighborhood');
export const listRecoveredNeighborhoodPaths=()=>[...paths];
export const isRecoveredNeighborhood=p=>set.has(p);
export function recoveredNeighborhoodScope(path){if(!set.has(path))return null;const r=getRouteRecord(path),d=getPublicationDisposition(path),m=getCommercialGeography('neighborhood',r.market);if(r.family!=='neighborhood'||d.remaining.join(',')!=='POLYGON_SCOPE_NOT_VALIDATED'||!m?.zips.length||m.name!==r.name||m.zips.some(z=>getPostalIdentity(z)?.state!==r.state))throw Error('Invalid recovered named area '+path);return {path,family:'neighborhood',name:r.name,state:r.state,parent:r.parent,provider:null,zips:[...new Set(m.zips)].sort(),orderedZips:[...new Set(m.zips)],origin:'associated-zip-recovery',identity:r.identity};}
