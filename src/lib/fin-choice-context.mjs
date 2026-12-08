import { resolve } from 'node:path';
/** Shopping context from existing dated FIN records, never an offer eligibility rule. */
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const data=JSON.parse(gunzipSync(readFileSync(resolve(process.cwd(),'src/data/research/fin-choice-context.json.gz'))));
if(data.schema!==1||data.period!=='2025-12-31')throw Error('Invalid choice context');
export function zipChoiceContext(zip){return typeof zip==='string'&&Object.hasOwn(data.rows,zip)?structuredClone(data.rows[zip]):null;}
/** One practical example, limited to this guide's associated ZIPs, not another research section. */
export function localChoiceContext(scope,{avoidZip=null}={}){
 if(!scope||scope.provider||!['city','neighborhood','zip'].includes(scope.family))return null;
 const rows=[...new Set(scope.zips)].sort().filter(z=>Object.hasOwn(data.rows,z));
 // Prefer another ZIP if the limited-choice section already discusses one.
 rows.sort((a,b)=>Number(a===avoidZip)-Number(b===avoidZip));
 for(const z of rows){const r=data.rows[z];if(r.smaller)return {zip:z,kind:'smaller',rows:structuredClone(r.smaller)};}
 for(const z of rows){const r=data.rows[z];if(r.border)return {zip:z,kind:'border',rows:structuredClone(r.border)};}
 return null;
}
