/** Buyer-facing geography examples chosen from the exact source scope, never from a neighboring market's offer catalog. */
import {zipResearchProfile} from './fin-research.mjs';
import {providerCoverageContrasts} from './fin-editorial.mjs';
import {postal,stateFamily,postalShoppingUrl} from './geographic-scope.mjs';
const types=['fiber','cable','fixed_wireless'];
const valid=(n)=>Array.isArray(n)&&typeof n[0]==='string'&&Number.isFinite(n[1])&&n[1]>=0&&n[1]<=100&&Number.isFinite(n[2])&&Number.isFinite(n[3])&&n[3]>0&&n[2]>=0&&n[2]<=n[3];
const cleanNetwork=n=>valid(n)?{name:n[0],percent:n[1],locations:n[2],denominator:n[3]}:null;
const cmp=(a,b)=>a.zip.localeCompare(b.zip);
export function localNetworkMatchup(scope){
 if(!scope||scope.provider||scope.family==='historical-location'||scope.zips.length<2)return null;
 const rows=[];for(const zip of new Set(scope.zips)){const meta=postal(zip);if(meta?.state!==scope.state)throw Error('Mismatched geography '+zip);const source=zipResearchProfile(zip);if(!source||source.period!=='2025-12-31')continue;const network=Object.fromEntries(types.map(t=>[t,cleanNetwork(source.network?.[t])]));rows.push({zip,name:meta.name,network,href:postalShoppingUrl(zip)});}
 if(rows.length<2)return null;const byZip=new Map(),contrasts=[];
 // Select high and low examples from a single comparable reported technology. Missing reports are not zeros.
 for(const type of types){const records=rows.filter(r=>r.network[type]).sort((a,b)=>a.network[type].percent-b.network[type].percent||cmp(a,b));if(records.length<2)continue;const lo=records[0],hi=records.at(-1);const gap=Number((hi.network[type].percent-lo.network[type].percent).toFixed(2));if(gap<10)continue;contrasts.push({type,gap,low:lo.zip,high:hi.zip});byZip.set(lo.zip,lo);byZip.set(hi.zip,hi);}
 if(!contrasts.length)return null;return {period:'2025-12-31',total:scope.zips.length,measured:rows.length,rows:[...byZip.values()].sort(cmp),contrasts:contrasts.sort((a,b)=>b.gap-a.gap||a.type.localeCompare(b.type)),statewide:stateFamily(scope.family)};
}
/** Coverage contrasts require an exact matching source reporting identity. */
export function providerStateMatchup(scope){if(!scope?.provider||scope.family!=='provider-state')return null;return providerLocalMatchup(scope);}
export function providerLocalMatchup(scope){if(!scope?.provider||!['provider-city','provider-state'].includes(scope.family))return null;const p=providerCoverageContrasts(scope.zips,scope.provider);if(!p)return null;return {...p,groups:p.groups.map(g=>({...g,high:{zip:g.high.zip,network:cleanNetwork(g.high.network)},low:{zip:g.low.zip,network:cleanNetwork(g.low.network)}}))};}
