/** Public, dated editorial context, restricted to the city's own ZIP inventory. */
import {zipEditorialCase} from './fin-editorial.mjs';
import {correctedFiberContext,format,extendedCase,insightText} from './fin-extended.mjs';
const allowed=new Set(['FIBER_CABLE_REPORTED_SPEED_GAP','V11_DOWNLOAD_COMPARISON','LOCAL_FIBER_CABLE_FOOTPRINT_GAP','FIBER_CABLE_ASYMMETRY','DIFFERENT_REPORTED_SPEED_TIERS','V11_UPLOAD_COMPARISON','CURRENT_NEIGHBOR_FIBER_GAP','CURRENT_NEIGHBOR_CABLE_GAP','STATE_RELATIVE_FIBER_FOOTPRINT']);
// Imported findings determine the shopper question, not the numerical answer. Recalculate from typed source rows.
function shoppingFact(f){
 let row,typed;
 switch(f.category){
 case 'FIBER_CABLE_REPORTED_SPEED_GAP':case 'V11_DOWNLOAD_COMPARISON':
  row=zipEditorialCase(f.zip,'speed');return row?{detail:`${row[1][0]} reports a fiber download ceiling of ${format(row[1][1])} Mbps, while ${row[2][0]} reports a cable ceiling of ${format(row[2][1])} Mbps. Confirm the available tier at your address.`,kind:'speed'}:{detail:'Compare the reported connection type and available speed tiers at your address.'};
 case 'LOCAL_FIBER_CABLE_FOOTPRINT_GAP':case 'FIBER_CABLE_ASYMMETRY':
  row=zipEditorialCase(f.zip,'footprint');return row?{detail:`${row[1][0]} reports a fiber footprint of ${format(row[1][1])}% and ${row[2][0]} reports a cable footprint of ${format(row[2][1])}% in this ZIP source. These separate network footprints are not combined household coverage.`,kind:'footprint'}:{detail:'Compare the connection types available at your address.'};
 case 'V11_UPLOAD_COMPARISON':
  typed=extendedCase(f.zip,'upload');return typed?{detail:insightText('upload',typed),topic:'upload'}:{detail:'Compare upload performance for working from home.'};
 case 'DIFFERENT_REPORTED_SPEED_TIERS':
  typed=extendedCase(f.zip,'tier_depth');return typed?{detail:insightText('tier_depth',typed),topic:'tier_depth'}:{detail:'Compare the speed tiers available at your address.'};
 case 'CURRENT_NEIGHBOR_FIBER_GAP':case 'CURRENT_NEIGHBOR_CABLE_GAP':
  row=zipEditorialCase(f.zip,'border',f.category.includes('FIBER')?'fiber':'cable');return row?{detail:`The leading reported ${row[1]} footprint is ${format(row[2])}% here and ${format(row[4])}% in bordering ZIP ${row[3]}. These are the leading individual network reports, not necessarily the same provider. Shop using your service ZIP.`,kind:'border'}:{detail:'Nearby addresses can have different service options; use your own ZIP.'};
 case 'STATE_RELATIVE_FIBER_FOOTPRINT':{const c=correctedFiberContext(f.zip);return c?{detail:`The largest individual reported fiber footprint in this ZIP is ${format(c[0])}%, compared with a median of ${format(c[1])}% across ${format(c[2])} direct-evidence ZIP areas in its state or jurisdiction (including ZIPs with no fiber report). This is not a household coverage estimate.`}:{detail:'Check fiber and alternative connection types for your home.'};}
 default:return null;
 }
}
export function selectCityResearch(evidence,zips,{includeTopic=false}={}){
 const local=new Set(zips),seen=new Set(),out=[],shown=new Set();
 for(const f of evidence?.facts||[]){
  if(!allowed.has(f.category)||f.period!=='2025-12-31'||!local.has(f.zip)||!Array.isArray(f.refs)||!f.refs.length||typeof f.detail!=='string'||!f.detail.trim()||seen.has(f.category))continue;
  const fact=shoppingFact(f),key=fact?.kind||fact?.topic||fact?.detail;if(!fact||shown.has(key))continue;
  seen.add(f.category);shown.add(key);out.push({zip:f.zip,detail:fact.detail,period:f.period,...(includeTopic?{kind:fact.kind||null,topic:fact.topic||null}:{})});
  if(out.length===2)break;
 }
 return out;
}
export function summarizeZipChoices(rows){
 const states=new Map(),national={total:0,none:0,one:0,multiple:0};
 for(const row of rows){
  const {state,providers}=row;if(!state||!Array.isArray(providers))throw Error('Invalid ZIP market');
  const s=states.get(state)||{state,total:0,none:0,one:0,multiple:0};
  const category=providers.length===0?'none':providers.length===1?'one':'multiple';
  s.total++;s[category]++;national.total++;national[category]++;states.set(state,s);
 }
 return {national,states:[...states.values()].sort((a,b)=>a.state.localeCompare(b.state))};
}
