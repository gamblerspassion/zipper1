/** Add original independent ZIP targets backed by approved local wired reporting. */
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {getSupplementalMask} from './supplemental-market.mjs';
import {supplementalZipEvidence,expansionStateDirectory,getSupplementalExpansionFamily} from './supplemental-local.mjs';
import {providerLocalReports} from './fin-editorial.mjs';
const zips=JSON.parse(readFileSync(resolve('src/data/geography/recovered-independent-zips.json'),'utf8'));
export const listRecoveredIndependentZips=()=>[...zips];
const additional=JSON.parse(readFileSync(resolve('src/data/geography/recovered-supplemental-independent-zips.json'),'utf8'));
export const listAdditionalIndependentZips=()=>Object.keys(additional);
const extraStates=new Map(expansionStateDirectory().filter(s=>getSupplementalExpansionFamily(s.path)==='state').map(s=>[s.path,s]));
export function supplementalStateRecord(path){const s=extraStates.get(path);return s?{family:'state',state:s.state,name:s.name,market:s.state,parent:null,provider:'',status:'STAGED',holds:[],scope:'STATE',coverage:'SUPPLEMENTAL_STATE_DIRECTORY'}:null;}
export function addIndependentZipRoutes(registry,postal,market){
 const states=new Map(Object.entries(registry).filter(([,r])=>r.family==='state').map(([p,r])=>[r.state,p]));
 if(new Set(zips).size!==zips.length)throw Error('Duplicate independent ZIP');
 for(const zip of zips){const path='/internet-providers/zip/'+zip,role=postal[zip],row=market.zip[zip];
  if(!/^\d{5}$/.test(zip)||registry[path]||role?.role!=='INDEPENDENT_ZIP_DETAIL'||role.destination||!row?.[2].length||!states.has(row[1]))throw Error('Invalid independent ZIP recovery '+zip);
  const [name,state]=row;
  registry[path]={family:'zip',market:zip,name,state,parent:states.get(state),provider:'',identity:zip,legacy:false,source:'/zip/'+zip,scope:'ZIP',coverage:'EXACT_APPROVED_WIRED_ZIP_REPORT',holds:[],status:'STAGED'};
  postal[zip]={...role,destination:path};
 }
 for(const [zip,{parent,coverage}] of Object.entries(additional)){
  const path='/internet-providers/zip/'+zip,role=postal[zip],row=market.zip[zip],state=states.get(row?.[1]);
  const bits={'att-air':1,'starlink':2,'tmobile-5g':8};
  const supplemental=coverage==='EXACT_APPROVED_SUPPLEMENTAL_ZIP_REPORT'&&supplementalZipEvidence(zip)?.providers.some(v=>(getSupplementalMask(zip)&bits[v.slug])&&providerLocalReports([zip],v.slug).some(r=>r.locations>0));
  const wired=coverage==='EXACT_APPROVED_WIRED_ZIP_REPORT'&&row?.[2].some(([i,mask])=>providerLocalReports([zip],market.catalog[i].slug).some(r=>r.locations>0&&(r.technology==='fiber'?mask&1:r.technology==='cable'?mask&2:0)));
  if(!/^\d{5}$/.test(zip)||registry[path]||role?.role!=='INDEPENDENT_ZIP_DETAIL'||role.destination||!row||!(state===parent||(!state&&supplementalStateRecord(parent)?.state===row[1]))||!(wired||supplemental))throw Error('Invalid additional independent ZIP '+zip);
  registry[path]={family:'zip',market:zip,name:row[0],state:row[1],parent,provider:'',identity:zip,legacy:false,source:'/zip/'+zip,scope:'ZIP',coverage,holds:[],status:'STAGED'};
  postal[zip]={...role,destination:path};
 }
}
