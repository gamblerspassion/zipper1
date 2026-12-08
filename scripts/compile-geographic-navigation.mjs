/** Generate compact regional navigation indexes, separate from the exact ZIP shopping lookup. */
import {writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {listZipCodes} from '../src/lib/commercial-market.mjs';
import {postalNavigation} from '../src/lib/geographic-scope.mjs';
import {preferredGuide} from '../src/lib/client/zip-routing.mjs';
import {gzipSync} from 'node:zlib';
export function writeGeographicNavigation(directory){mkdirSync(directory,{recursive:true});const regions=new Map();let entries=0,associations=0,maxGzip=0;for(const zip of listZipCodes()){
 const n=postalNavigation(zip);const paths=[...(n.detail?[{path:n.detail,name:'ZIP '+zip,family:'zip'}]:[]),...n.cities.map(c=>({...c,family:'city'})),...n.neighborhoods.map(c=>({...c,name:c.parentName?c.name+' — '+c.parentName:c.name,family:'neighborhood'}))];if(!paths.length)continue;
 const prefix=zip.slice(0,3),r=regions.get(prefix)||{schema:1,places:[],rows:{},preferred:{},ids:new Map()};r.rows[zip]=paths.map(p=>{const key=p.path;if(!r.ids.has(key)){r.ids.set(key,r.places.length);r.places.push([p.path,p.name,p.family]);}return r.ids.get(key);});const primary=preferredGuide(n);if(primary&&r.ids.has(primary)&&r.rows[zip].includes(r.ids.get(primary)))r.preferred[zip]=r.ids.get(primary);regions.set(prefix,r);entries++;associations+=paths.length;}
 for(const [prefix,r] of regions){const bytes=JSON.stringify({schema:r.schema,places:r.places,rows:r.rows,preferred:r.preferred});writeFileSync(join(directory,'geography-'+prefix+'.json'),bytes);maxGzip=Math.max(maxGzip,gzipSync(bytes).length);}
 return {shards:regions.size,postalWithGuides:entries,associations,maxGzip};}
