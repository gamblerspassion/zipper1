/** Additive review of original, already targeted market routes using the accepted dated ZIP evidence.
 * Original H3 target decisions remain preserved. This corroborates shopping eligibility within
 * the documented ZIP cluster; never publishes a municipal coverage percentage or a new territory.
 */
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const read=p=>JSON.parse(readFileSync(resolve('src/data',p),'utf8'));
export const verifiedBalanceNames={
 '/internet-providers/augusta-ga': ['/internet/ga/augusta-richmond-county-consolidated-government-balance','https://www.census.gov/quickfacts/fact/table/augustarichmondcountyconsolidatedgovernmentbalancegeorgia/AGE775224'],
 '/internet-providers/indianapolis-in': ['/internet/in/indianapolis-city-balance','https://www.census.gov/quickfacts/fact/table/indianapoliscitybalanceindiana/RHI125223'],
 '/internet-providers/louisville-ky': ['/internet/ky/louisville-jefferson-county-metro-government-balance','https://www.census.gov/quickfacts/fact/table/louisvillejeffersoncountymetrogovernmentbalancekentucky/HSG651223'],
 '/internet-providers/nashville-tn': ['/internet/tn/nashville-davidson-metropolitan-government-balance','https://www.census.gov/quickfacts/geo/chart/nashvilledavidsonmetropolitangovernmentbalancetennessee/PST045225']
};
export function finalTargetCloseout({registry,market,postal,target,dispositions}){
 const pr=read('research/provider-zip-research.json'), profiles=read('research/zip-summary.json');
 const result=new Map();
 const permits=(z,slug,tech)=>market.zip[z]?.[2].some(([i,mask])=>market.catalog[i].slug===slug&&(mask&(tech==='fiber'?1:2)));
 const scopeProof=(zs,only=null)=>{let covered=0,denominator=0,measured=0;const missing=[];for(const z of new Set(zs)){
  const all=Object.values(profiles[z]?.network||{}),denoms=new Set(all.map(v=>v[3]));
  if(denoms.size!==1){missing.push(z);continue;}
  const den=[...denoms][0];if(!Number.isFinite(den)||den<=0){missing.push(z);continue;}
  measured++;denominator+=den;let lower=0;
  for(const [i] of market.zip[z]?.[2]||[]){const slug=market.catalog[i].slug;if(only&&slug!==only)continue;for(const [tech,v] of Object.entries(pr[slug]?.[z]||{}))if(['fiber','cable'].includes(tech)&&permits(z,slug,tech)&&v[3]===den&&Number.isFinite(v[2])&&v[2]>=0&&v[2]<=den)lower=Math.max(lower,v[2]);}
  // Networks can overlap: at most the largest proven individual footprint per disjoint ZIP.
  covered+=lower;
 }return {covered,denominator,measured,missing,percent:denominator?100*covered/denominator:0};};
 const qualifies=v=>v.covered>=1000&&v.percent>=30;
 const accept=(p,reason,proof)=>{const d=dispositions.get(p);if(!d||!d.remaining.length||result.has(p))throw Error('Invalid final target review '+p);result.set(p,{path:p,family:d.family,reason,previousHolds:[...d.remaining],proof});};
 const candidate=p=>dispositions.get(p)?.decision==='TEMPLATE_CANDIDATE'||result.has(p);
 const cities=new Set();
 for(const [p,r] of Object.entries(registry)){
  if(r.family!=='city')continue;const d=dispositions.get(p);if(!d?.remaining.length)continue;
  const allowed=new Set(['CITY_ALIAS_IDENTITY_UNVERIFIED','COVERAGE_DISAGREEMENT','QUALIFYING_PROVIDER_SET_NOT_CORROBORATED']);
  if(d.remaining.some(h=>!allowed.has(h)))continue;
  const old=target.changes[p];if(!old||!['CITY_ALIAS_IDENTITY_UNVERIFIED','QUALIFYING_PROVIDER_SET_NOT_CORROBORATED'].includes(old[0]))continue;
  const m=market.city[r.market];if(!m||m[0]!==r.name||m[1]!==r.state||!m[2].length||m[2].some(z=>market.zip[z]?.[1]!==r.state))continue;
  const alias=verifiedBalanceNames[p];
  if(d.remaining.includes('CITY_ALIAS_IDENTITY_UNVERIFIED')&&(!alias||alias[0]!==r.source||!r.legacy))continue;
  if(!alias&&r.source!==`/internet/${r.state.toLowerCase()}/${p.split('/').at(-1).slice(0,-3)}`)continue;
  const proof=scopeProof(m[2]);if(!qualifies(proof))continue;
  accept(p,'ORIGINAL_TARGET_AND_DATED_APPROVED_ZIP_LOWER_BOUND',{...proof,sourceIdentity:r.source,identityReference:alias?.[1]||null,scope:'Measured associated ZIP areas only; original H3 targeting retained'});cities.add(p);
 }
 for(const [p,r] of Object.entries(registry)){
  const d=dispositions.get(p);if(!d?.remaining.length||result.has(p))continue;
  if(r.family==='provider-city'&&cities.has(r.parent)&&d.remaining.every(h=>['COVERAGE_DISAGREEMENT','PROVIDER_CITY_PARENT_OR_IDENTITY_UNVERIFIED'].includes(h))&&target.changes[p]?.[0]==='PROVIDER_CITY_PARENT_OR_IDENTITY_UNVERIFIED'){
   const m=market.city[r.market],parent=registry[r.parent];if(!m||r.market!==parent.market||r.name!==parent.name||r.state!==parent.state||r.identity!==`${r.provider}|https://internet-4-all.com${r.parent}/`)continue;
   const proof=scopeProof(m[2],r.provider);if(qualifies(proof))accept(p,'ORIGINAL_PROVIDER_TARGET_AND_MATCHED_ZIP_LOWER_BOUND',{...proof,provider:r.provider,parent:r.parent});
  }
  if(r.family==='zip'&&d.remaining.every(h=>['COVERAGE_DISAGREEMENT','ZIP_TARGET_EVIDENCE_NOT_CORROBORATED'].includes(h))&&target.changes[p]?.[0]==='ZIP_TARGET_EVIDENCE_NOT_CORROBORATED'&&postal[r.market]?.role==='INDEPENDENT_ZIP_DETAIL'&&market.zip[r.market]?.[2].length){
   const parent=[...cities].find(c=>market.city[registry[c].market][2].includes(r.market));
   if(parent&&market.zip[r.market][1]===r.state)accept(p,'ORIGINAL_INDEPENDENT_ZIP_WITH_CORROBORATED_TARGET_PARENT',{parent,zip:r.market});
  }
  if(r.family==='neighborhood'&&cities.has(r.parent)&&d.remaining.join(',')==='NEIGHBORHOOD_TARGET_SCOPE_UNVERIFIED'&&target.changes[p]?.[0]==='NEIGHBORHOOD_TARGET_SCOPE_UNVERIFIED'){
   const area=market.area[r.market],parent=registry[r.parent],city=market.city[parent.market];
   if(area&&!area[4]&&area[0]===r.name&&area[1]===r.state&&area[3]===parent.source&&r.source===parent.source&&area[2].length&&area[2].every(z=>market.zip[z]?.[1]===r.state)&&area[2].some(z=>city[2].includes(z))&&area[2].some(z=>market.zip[z]?.[2].length))accept(p,'ORIGINAL_NAMED_AREA_WITH_CORROBORATED_TARGET_PARENT',{parent:r.parent,zips:area[2],sourceIdentity:r.market});
  }
 }
 return result;
}
