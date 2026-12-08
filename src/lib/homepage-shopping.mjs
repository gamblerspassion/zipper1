/** Homepage discovery from the existing geographic and network layers, not fabricated nationwide coverage. */
import {getPhase5CandidatePaths} from './phase3-dispositions.mjs';
import {listSupplementalExpansionPaths,getSupplementalExpansionFamily} from './supplemental-local.mjs';
import {routeScope} from './geographic-scope.mjs';
import {nationalIntelligence} from './geographic-intelligence.mjs';
export function homeStateDirectory(names={}){const paths=[...getPhase5CandidatePaths('state'),...listSupplementalExpansionPaths().filter(p=>getSupplementalExpansionFamily(p)==='state')];const states=new Map();for(const path of new Set(paths)){const m=routeScope(path);if(!m||m.family!=='state'||!m.zips.length)throw Error('Invalid state shopping guide: '+path);if(states.has(m.state))throw Error('Duplicate state shopping guide: '+m.state);states.set(m.state,{abbr:m.state,name:names[m.state]||m.name,path});}return [...states.values()].sort((a,b)=>a.name.localeCompare(b.name));}
export function homeNetworkSnapshot(){const s=nationalIntelligence().aggregate.network.thresholds;return {measured:s.direct,total:s.all,rows:[{label:'Fiber',count:s.fiber25,path:'/internet-types/fiber'},{label:'Cable',count:s.cable25,path:'/internet-types/cable'},{label:'Fixed wireless',count:s.wireless25,path:'/internet-types/fixed-wireless'}]};}
