/** Reproduce the research-only ZIP network-choice report from Phase One's public regional evidence. */
import {readFileSync,readdirSync,writeFileSync} from 'node:fs';import {fileURLToPath} from 'node:url';
import {postal,isKnownZip} from '../src/lib/geographic-scope.mjs';import {listZipCodes} from '../src/lib/commercial-market.mjs';
const init=()=>({inventory:0,direct:0,none:0,one:0,multiple:0,oneWithWireless:0,unknown:0});
export function choiceStudy(){const national=init(),states=new Map(),examples=[],seen=new Set(),byZip=new Map();let sourceRows=0;
 const directory=new URL('../public/data/fin-research/',import.meta.url);
 for(const f of readdirSync(directory).filter(x=>/^zip-\d{3}\.json$/.test(x)).sort())for(const [zip,record] of Object.entries(JSON.parse(readFileSync(new URL(f,directory),'utf8')))){
  if(seen.has(zip)||!isKnownZip(zip)||record.basis!=='2020_CENSUS_ZCTA'||!record.network?.length)throw Error('Invalid direct evidence '+zip);seen.add(zip);
  const wired=new Map(),wireless=new Set();for(const row of record.network){const [name,,identity,technology,,count,total,period]=row;sourceRows++;if(!identity||period!=='2025-12-31'||!Number.isInteger(count)||!Number.isInteger(total)||count<0||total<=0||count>total)throw Error('Invalid network evidence '+zip);if(4*count<total)continue;if(['fiber','cable'].includes(technology))wired.set(identity,name);if(technology==='fixed_wireless')wireless.add(identity);}
  // Distinguish a separate fixed-wireless reporting identity from the sole wired reporter.
  const separateWireless=[...wireless].filter(id=>!wired.has(id)).length;byZip.set(zip,{wired:[...wired],separateWireless});
 }
 for(const zip of listZipCodes()){const meta=postal(zip),state=meta.state,s=states.get(state)||init();states.set(state,s);const data=byZip.get(zip);for(const x of [national,s]){x.inventory++;if(!data){x.unknown++;continue;}x.direct++;x[data.wired.length===0?'none':data.wired.length===1?'one':'multiple']++;if(data.wired.length===1&&data.separateWireless)x.oneWithWireless++;}if(data?.wired.length===1&&data.separateWireless)examples.push({zip,name:meta.name,state,reporter:data.wired[0][1],wirelessIdentities:data.separateWireless});}
 const sample=[];const used=new Set();for(const x of examples.sort((a,b)=>a.state.localeCompare(b.state)||a.zip.localeCompare(b.zip))){if(used.has(x.state))continue;sample.push(x);used.add(x.state);if(sample.length===10)break;}
 return {schema:1,period:'2025-12-31',basis:'2020 Census ZCTA',threshold:'25% of source locations using exact counts',identity:'FCC reporting entity identifier (not retail parent company)',sourceRows,national,states:[...states].map(([state,x])=>({state,...x})).sort((a,b)=>a.state.localeCompare(b.state)),examples:sample};}
if(process.argv[1]===fileURLToPath(import.meta.url)){const output=choiceStudy();writeFileSync(new URL('../src/data/research/reported-network-choices.json',import.meta.url),JSON.stringify(output,null,2)+'\n');console.log(output.national,output.sourceRows);}
