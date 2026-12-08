import { resolve } from 'node:path';
/** Source-backed research, never a retail eligibility or checkout data source. Build time only. */
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const read=name=>JSON.parse(gunzipSync(readFileSync(resolve(process.cwd(),'src/data/research/'+name+'.json.gz'))));
const insights=read('extended-insights'),providerSpeeds=read('provider-speed-evidence'),contexts=read('corrected-fiber-context'),flags=read('zip-study-flags');
const clean=zips=>[...new Set(Array.isArray(zips)?zips:[])].filter(z=>typeof z==='string'&&/^\d{5}$/.test(z));
const own=(o,k)=>Object.hasOwn(o,k)?o[k]:null;
const topics=['qualification_gap','tier_depth','multi_gig','same_network','wired_wireless','dsl_alternative','upload','wired_choices'];
const families={qualification_gap:'qualification',tier_depth:'speed_depth',multi_gig:'speed_depth',same_network:'technology',wired_wireless:'technology',dsl_alternative:'alternative',upload:'upload',wired_choices:'network_choice'};
const heading={qualification_gap:'Overall reporting versus 100/20 Mbps qualification',tier_depth:'How widely are gigabit and multi-gig tiers reported?',multi_gig:'What does a multi-gigabit report establish?',same_network:'One reporting network, different connection types',wired_wireless:'Wired and fixed wireless reports',dsl_alternative:'Where DSL and faster alternatives are reported',upload:'Compare upload ceilings before choosing a plan',wired_choices:'Compare distinct wired reporting identities'};
export const tech=t=>({fiber:'fiber',cable:'cable',dsl:'DSL',fixed_wireless:'fixed wireless',satellite:'satellite'}[t]||t);
export const format=n=>typeof n==='number'&&Number.isFinite(n)?n.toLocaleString('en-US',{maximumFractionDigits:2}):'not reported';
const footprint=a=>`${a[0]} (${tech(a[1])}) reports ${format(a[2])}% of its ZIP-area source locations (${format(a[3])} of ${format(a[4])})`;
const speed=a=>`${a[0]} (${tech(a[1])}) reports a ${format(a[2])} Mbps download ceiling and ${format(a[3])} Mbps upload ceiling`;
export function insightText(kind,rows){const [a,b]=rows;switch(kind){
 case 'qualification_gap':return `${a[0]} (${tech(a[1])}) has ${format(a[2])} of ${format(a[4])} source locations in its overall footprint, compared with ${format(a[3])} meeting the reported 100 Mbps download and 20 Mbps upload threshold in the matching R24 source record. These are source counts, not a speed test or proof of order eligibility.`;
 case 'tier_depth':return `${a[0]} (${tech(a[1])}) has ${format(a[5]['1000'])} source locations in the 1,000 Mbps download threshold and ${format(a[5]['2000'])} in the 2,000 Mbps threshold, out of ${format(a[4])} locations reported for this network and technology. Threshold groups are nested, not additional households. Confirm the purchasable tier at your address.`;
 case 'multi_gig':return `${a[0]} (${tech(a[1])}) reports a maximum download ceiling of ${format(a[2])} Mbps. ${format(a[5]['2000'])} of its ${format(a[4])} source locations are reported at the 2,000 Mbps download threshold. The maximum is not necessarily offered at every one of those locations.`;
 case 'same_network':return `${footprint(a)}; ${footprint(b)}. These are separate connection-type reports associated with the same reporting identity, not interchangeable retail services.`;
 case 'wired_wireless':case 'wired_choices':return `${footprint(a)}; ${footprint(b)}. Compare the connection and monthly cost at your own address; the footprints cannot be added together.`;
 case 'dsl_alternative':return `${speed(a)}; ${speed(b)}. These records may represent different addresses; compare the actual options for your home.`;
 case 'upload':return `${a[0]} (${tech(a[1])}) reports an upload ceiling of ${format(a[3])} Mbps, compared with ${format(b[3])} Mbps for ${b[0]} (${tech(b[1])}). Compare upload, not just downloads, for video calls and backups.`;
 default:return null;}}
export function extendedCase(zip,kind){return own(own(insights,zip)||{},kind);}
export function extendedExamples(zips,{limit=3,excludeTopics=[],accept=()=>true}={}){const eligible=clean(zips).filter(z=>own(insights,z));const result=[],seen=new Set(excludeTopics.map(k=>families[k]||k)),used=new Set();
 // Rotate topic ordering deterministically by geography; select distinct buyer questions and prefer distinct ZIPs.
 const offset=eligible.length?Number(eligible[0])%topics.length:0,ordered=[...topics.slice(offset),...topics.slice(0,offset)];
 for(const kind of ordered){if(seen.has(families[kind]))continue;const candidates=eligible.filter(z=>own(insights[z],kind)&&accept({zip:z,kind,rows:insights[z][kind]}));if(!candidates.length)continue;const z=candidates.find(z=>!used.has(z))||candidates[0];const rows=insights[z][kind];result.push({zip:z,kind,heading:heading[kind],rows,text:insightText(kind,rows)});seen.add(families[kind]);used.add(z);if(result.length>=limit)break;}return result;}
export function scopedStudy(zips){const out=Object.fromEntries(flags.fields.map(k=>[k,0]));let missing=0;for(const z of clean(zips)){const m=own(flags.rows,z);if(m===null){missing++;continue;}flags.fields.forEach((k,i)=>out[k]+=Number(Boolean(m&(1<<i))));}return {...out,missing};}
export function nationalStudy(){return read('study-scope');}
export function correctedFiberContext(zip){return own(contexts,zip);}
export function providerSpeedExamples(zips,slug,{statewide=false}={}){const rows=own(providerSpeeds,slug);if(!rows)return {matched:0,examples:[]};const local=clean(zips).filter(z=>own(rows,z));if(statewide)return {matched:local.length,examples:[]};const candidates=local.flatMap(zip=>Object.values(rows[zip]).map(row=>({zip,row}))).sort((a,b)=>b.row[2]-a.row[2]||a.zip.localeCompare(b.zip)||a.row[1].localeCompare(b.row[1]));const examples=[],seen=new Set();for(const a of candidates){if(seen.has(a.row[1]))continue;seen.add(a.row[1]);examples.push(a);if(examples.length===2)break;}return {matched:local.length,examples};}

/** Same source provider ID + technology, distinct ZIPs; no retail plan inference. */
export function providerSpeedContrast(zips,slug){const data=own(providerSpeeds,slug);if(!data)return null;const groups=new Map();for(const zip of clean(zips))for(const row of Object.values(own(data,zip)||{})){if(!row[6]||!Number.isFinite(row[2])||row[2]<=0)continue;const key=row[1]+'|'+row[6],g=groups.get(key)||{low:null,high:null};const x={zip,row};if(!g.low||row[2]<g.low.row[2]||(row[2]===g.low.row[2]&&zip<g.low.zip))g.low=x;if(!g.high||row[2]>g.high.row[2]||(row[2]===g.high.row[2]&&zip<g.high.zip))g.high=x;groups.set(key,g);}const eligible=[...groups.values()].filter(g=>g.high.zip!==g.low.zip&&g.high.row[2]-g.low.row[2]>=100&&g.high.row[2]>=2*g.low.row[2]);return eligible.sort((a,b)=>(b.high.row[2]-b.low.row[2])-(a.high.row[2]-a.low.row[2])||a.low.zip.localeCompare(b.low.zip)||a.high.zip.localeCompare(b.high.zip)||a.low.row[1].localeCompare(b.low.row[1])||String(a.low.row[6]).localeCompare(String(b.low.row[6])))[0]||null;}
