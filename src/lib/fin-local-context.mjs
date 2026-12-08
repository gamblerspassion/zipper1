import { resolve } from 'node:path';
/** Build-time geographic evidence only. Do not use in offer eligibility or checkout. */
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {zipResearchProfile} from './fin-research.mjs';
import {localChoiceContext} from './fin-choice-context.mjs';
const data=JSON.parse(gunzipSync(readFileSync(resolve(process.cwd(),'src/data/research/fin-local-context.json.gz'))));
if(data.schema!==1||data.currentPeriod!=='2025-12-31'||data.historicalPeriod!=='unconfirmed')throw Error('Invalid local research context');
const own=(z)=>Object.hasOwn(data.rows,z)?data.rows[z]:null;
const clean=zips=>[...new Set(Array.isArray(zips)?zips:[])].filter(z=>typeof z==='string'&&/^\d{5}$/.test(z)).sort();
const historicalLabels=[
 'Fiber reported',
 'Cable reported without fiber',
 'Two or more distinct fiber reporting identities',
 'Exactly one of fiber or cable reported'
];
export const archiveDate='Observation date not independently confirmed';
export function zipLocalContext(zip){const r=own(zip);return r?{wiredIdentities:r[0],separateWirelessIdentities:r[1],historical:r.slice(2).map(([count,cells],i)=>({metric:i,label:historicalLabels[i],count,cells}))}:null;}
export function summarizeLocalChoices(zips){const local=clean(zips);const result={total:local.length,direct:0,none:0,one:0,multiple:0,oneWithWireless:0};for(const z of local){const r=own(z);if(!r)continue;result.direct++;result[r[0]===0?'none':r[0]===1?'one':'multiple']++;if(r[0]===1&&r[1]>0)result.oneWithWireless++;}return result;}
const knownMetrics=(r)=>r.slice(2).map(([count,cells],i)=>({metric:i,label:historicalLabels[i],count,cells}));
/** Compare ceilings from a single dated ZIP source, without assuming the same locations or offers. */
export function alternativeSpeedContrast(zip){
 const record=zipResearchProfile(zip);if(record?.period!==data.currentPeriod)return null;
 const valid=row=>Array.isArray(row)&&typeof row[0]==='string'&&Number.isFinite(row[1])&&row[1]>0;
 const wired=['fiber','cable'].filter(t=>valid(record.speed?.[t])).map(t=>[t,record.speed[t]]).sort((a,b)=>b[1][1]-a[1][1]||a[0].localeCompare(b[0]))[0];
 const wireless=record.speed?.fixed_wireless;if(!wired||!valid(wireless))return null;
 const low=Math.min(wired[1][1],wireless[1]),high=Math.max(wired[1][1],wireless[1]);if(high-low<100||high<2*low)return null;
 const row=(technology,[name,download,upload])=>({technology,name,download,upload:Number.isFinite(upload)&&upload>0?upload:null});
 return {wired:row(wired[0],wired[1]),wireless:row('fixed_wireless',wireless)};
}
// Prefer significant, distinct geographic observations. Zero and missing are not interchangeable.
function informative(r){return knownMetrics(r).filter(m=>m.cells>=10&&m.count>0&&m.count*10>=m.cells&&(m.metric!==0||m.count<m.cells));}
export function localContext(scope){
 if(!scope||scope.provider||scope.family==='historical-location')return null;
 const zips=clean(scope.zips),measured=zips.filter(z=>own(z));if(!measured.length)return null;
 const statewide=scope.family==='state',choice=summarizeLocalChoices(zips);
 const limited=measured.filter(z=>own(z)[0]<=1);
 // For non-state pages, lead with a practical limited-choice example, not a second generic technology table.
 const choices=limited.sort((a,b)=>own(a)[0]-own(b)[0]||own(b)[1]-own(a)[1]||a.localeCompare(b));
 const choiceZip=choices[0]||null;
 const currentExample=!statewide&&choiceZip?{zip:choiceZip,wiredIdentities:own(choiceZip)[0],separateWirelessIdentities:own(choiceZip)[1],speedContrast:alternativeSpeedContrast(choiceZip)}:null;
 const historicalCandidates=measured.map(zip=>({zip,metrics:informative(own(zip))})).filter(x=>x.metrics.length>0);
 historicalCandidates.sort((a,b)=>b.metrics.length-a.metrics.length||Number(b.metrics.some(m=>m.metric===2))-Number(a.metrics.some(m=>m.metric===2))||a.zip.localeCompare(b.zip));
 const h=historicalCandidates[0];let archiveExample=null;
 if(h){const chosen=[],seen=new Set();for(const m of [...h.metrics].sort((a,b)=>[2,1,3,0].indexOf(a.metric)-[2,1,3,0].indexOf(b.metric))){const key=m.count+'/'+m.cells;if(seen.has(key))continue;seen.add(key);chosen.push(m);if(chosen.length===2)break;}archiveExample={zip:h.zip,metrics:chosen};}
 const choiceExample=localChoiceContext(scope,{avoidZip:currentExample?.zip});
 if(!statewide&&!currentExample&&!archiveExample&&!choiceExample)return null;
 return {currentPeriod:data.currentPeriod,historicalPeriod:data.historicalPeriod,choice:statewide?choice:null,currentExample,choiceExample,archiveExample,archivalZipCount:measured.length};
}
