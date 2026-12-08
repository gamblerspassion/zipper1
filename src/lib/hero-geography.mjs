import { resolve } from 'node:path';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {routeScope} from './geographic-scope.mjs';
const shapes=JSON.parse(readFileSync(resolve(process.cwd(),'src/data/geography/state-map-paths.json')));
let regions;
const coords=d=>[...d.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)].map(m=>[Number(m[1]),Number(m[2])]);
export function heroGeography(path){
 if(!path)return {kind:'national',viewBox:'0 0 960 560',shapes:Object.entries(shapes).map(([label,d])=>({label,d})),count:0};
 const scope=routeScope(path);if(!scope)return null;
 regions??=JSON.parse(gunzipSync(readFileSync(resolve(process.cwd(),'src/data/geography/zcta-map-paths.json.gz')))).regions;
 const r=regions[scope.state];if(!r)return null;
 if(scope.family==='state')return {kind:'state',viewBox:'0 0 960 560',shapes:[{label:scope.name,d:r.outline}],count:scope.zips.length};
 const items=scope.zips.filter(z=>r.zips[z]).map(z=>({label:z,d:r.zips[z]}));if(!items.length)return null;
 const points=items.flatMap(x=>coords(x.d));if(!points.length)return null;
 let x=Infinity,y=Infinity,X=-Infinity,Y=-Infinity;for(const [a,b] of points){x=Math.min(x,a);y=Math.min(y,b);X=Math.max(X,a);Y=Math.max(Y,b);}
 const w=Math.max(X-x,2),h=Math.max(Y-y,2),pad=Math.max(w,h)*.08;
 return {kind:scope.family,viewBox:`${x-pad} ${y-pad} ${w+2*pad} ${h+2*pad}`,shapes:items,count:scope.zips.length};
}
