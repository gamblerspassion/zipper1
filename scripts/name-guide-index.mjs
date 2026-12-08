import {browseIndex,routeScope} from '../src/lib/geographic-scope.mjs';
import {nameKey} from '../src/lib/place-name.mjs';
/** Preserve exact locality identity, not a merged normalized name/state footprint. */
export function nameGuideIndex(){const groups=new Map(),seen=new Set();for(const row of browseIndex().values())for(const p of [...row.cities,...row.neighborhoods]){if(seen.has(p.path))continue;seen.add(p.path);const scope=routeScope(p.path),key=nameKey(scope.name,scope.state),a=groups.get(key)||[];a.push([p.path,scope.family,p.parentName?scope.name+' — '+p.parentName:scope.name,scope.zips]);groups.set(key,a);}for(const a of groups.values())a.sort((x,y)=>x[2].localeCompare(y[2])||x[0].localeCompare(y[0]));return groups;}
export function attachNameGuides(row,index){const [name,state,zips]=row,guideRows=index.get(nameKey(name,state))||[];return guideRows.length?[name,state,zips,guideRows]:row;}
