import { resolve } from 'node:path';
// Build-time, dated network research only. Never import into checkout or browser bundles.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const load=name=>JSON.parse(readFileSync(resolve(process.cwd(),'src/data/research/'+name),'utf8'));
const zipExamples=load('editorial-zip-examples.json');
const providers=load('provider-zip-research.json');
const routes=load('editorial-route-examples.json');
const identityData=JSON.parse(gunzipSync(readFileSync(resolve(process.cwd(),'src/data/research/provider-reporting-identities.json.gz'))));
if(identityData.period!=='2025-12-31')throw Error('Provider reporting identity period mismatch');
export const PERIOD='December 2025';
const identityNotes={
 'verizon-fios':'These are Verizon fiber reporting identities, not verified Fios retail product records. Verizon fixed wireless is excluded.',
 'tmobile-5g':'These are T-Mobile fixed wireless network reports, not confirmation of 5G radio technology, home internet capacity or a retail tier. Fiber records are excluded.',
 'att-air':'AT&T fixed wireless reporting is separate from AT&T fiber. The report is not confirmation of Internet Air eligibility.',
 'tmobile-fiber':'The source identifies Metronet fiber; confirm the current retail fiber brand at the address. T-Mobile fixed wireless is excluded.',
 'starlink':'Satellite reporting does not establish equipment, capacity, speeds or current offer eligibility at an address.'
};
const clean=zips=>[...new Set(Array.isArray(zips)?zips:[])].filter(z=>typeof z==='string'&&/^\d{5}$/.test(z));
export function zipEditorialCase(zip,kind,technology=null){return (Object.hasOwn(zipExamples,zip)?zipExamples[zip]:[]).find(row=>row[0]===kind&&(!technology||row[1]===technology))||null;}
export function editorialExamples(zips,{path='',statewide=false,excludeKinds=[],accept=()=>true}={}){
 if(statewide)return [];
 const list=clean(zips),allowed=new Set(list),seen=new Set(excludeKinds),out=[];
 const key=String(path).replace(/\/+$/,'');
 const selected=routes[key]||[];
 const candidates=[...selected,...list.sort((a,b)=>(zipExamples[b]?.length||0)-(zipExamples[a]?.length||0)||a.localeCompare(b)).flatMap(z=>(zipExamples[z]||[]).map(c=>[z,...c]))];
 for(const row of candidates){if(!allowed.has(row[0])||seen.has(row[1])||!accept(row))continue;out.push(row);seen.add(row[1]);if(out.length===3)break;}
 return out;
}
export function providerResearch(zips,slug,{statewide=false}={}){
 const scope=clean(zips),data=Object.hasOwn(providers,slug)?providers[slug]:null;
 if(!data)return null;
 const local=scope.filter(z=>Object.hasOwn(data,z));if(!local.length)return null;
 const tech=new Map();for(const z of local)for(const [t,n] of Object.entries(data[z])){const a=tech.get(t)||[];a.push({zip:z,network:n});tech.set(t,a);}
 const groups=[...tech].sort(([a],[b])=>a.localeCompare(b)).map(([technology,records])=>{records.sort((a,b)=>b.network[1]-a.network[1]||a.zip.localeCompare(b.zip));const high=records[0],low=records.at(-1);return {technology,count:records.length,examples:statewide?[]:high.zip===low.zip?[high]:[high,low]};});
 return {total:scope.length,matched:local.length,groups,note:identityNotes[slug]||null};
}

/** Exact reporting-identity ZIP membership; never a retail service or checkout authorization. */
export function providerReportedZips(slug){return Object.hasOwn(providers,slug)?Object.keys(providers[slug]):[];}

/** Only compare the same reporting identity and technology, not merely the same retail brand. */
export function providerCoverageContrasts(zips,slug){
 const scope=clean(zips),data=Object.hasOwn(providers,slug)?providers[slug]:null;
 if(!data)return null;
 const matched=scope.filter(z=>Object.hasOwn(data,z)),groups=new Map();
 for(const zip of matched)for(const [technology,network] of Object.entries(data[zip])){
  const id=identityData.rows[slug]?.[zip]?.[technology];
  if(!id||network[3]<=0||network[2]<0||network[2]>network[3]||!Number.isFinite(network[1]))continue;
  const key=technology+'|'+id,group=groups.get(key)||{technology,identity:id,low:null,high:null};
  const point={zip,network};if(!group.low||network[1]<group.low.network[1]||(network[1]===group.low.network[1]&&zip<group.low.zip))group.low=point;
  if(!group.high||network[1]>group.high.network[1]||(network[1]===group.high.network[1]&&zip<group.high.zip))group.high=point;groups.set(key,group);
 }
 const best=new Map();for(const g of groups.values()){const gap=Number((g.high.network[1]-g.low.network[1]).toFixed(2));if(gap<10||g.low.zip===g.high.zip)continue;const old=best.get(g.technology);if(!old||gap>old.gap||(gap===old.gap&&g.identity<old.identity))best.set(g.technology,{...g,gap});}
 return best.size?{period:'2025-12-31',total:scope.length,matched:matched.length,groups:[...best.values()].sort((a,b)=>a.technology.localeCompare(b.technology))}:null;
}

/** Full matched dated local reporting table. No service/retail guarantee. */
export function providerLocalReports(zips,slug){const local=Object.hasOwn(providers,slug)?providers[slug]:null;if(!local)return [];return clean(zips).flatMap(zip=>Object.entries(local[zip]||{}).filter(([tech,n])=>identityData.rows[slug]?.[zip]?.[tech]&&Number.isFinite(n[1])&&Number.isFinite(n[2])&&Number.isFinite(n[3])&&n[3]>0&&n[2]>=0&&n[2]<=n[3]&&n[1]>=0&&n[1]<=100).map(([technology,n])=>({zip,technology,name:n[0],percent:n[1],locations:n[2],denominator:n[3]})));}
