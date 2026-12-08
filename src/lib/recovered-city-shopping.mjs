/** Build-only named postal locality restoration. Not a city-boundary or index eligibility claim. */
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {gunzipSync} from 'node:zlib';
const input=JSON.parse(readFileSync(resolve('src/data/geography/recovered-city-shopping.json'),'utf8'));
if(input.schema!==1)throw Error('Invalid recovered city manifest');
const rows=JSON.parse(gunzipSync(Buffer.from(input.data,'base64'))), byZip=new Map();
for(const [path,[name,state,parent,zips,routing]] of Object.entries(rows)){
 if(!/^\/internet-providers\/[a-z0-9-]+$/.test(path)||!name||!state||!parent||!zips.length||!routing.length||routing.some(z=>!zips.includes(z)))throw Error('Invalid recovered locality '+path);
 for(const z of routing){if(byZip.has(z))throw Error('Duplicate recovered locality '+z);byZip.set(z,path);}
}
export function listRecoveredCityPaths(){return Object.keys(rows);}
export function recoveredCityScope(path){const r=rows[path];return r?{path,family:'city',name:r[0],state:r[1],parent:r[2],provider:null,zips:[...r[3]],orderedZips:[...r[3]],origin:'postal-recovery'}:null;}
export function recoveredCityForZip(zip){const p=byZip.get(zip);return p?recoveredCityScope(p):null;}
export function recoveredCityRecord(path){const s=recoveredCityScope(path);return s?{family:'city',name:s.name,state:s.state,parent:s.parent,market:path,identity:path,provider:'',legacy:true,scope:'POSTAL_LOCALITY',status:'RECOVERED_LOOKUP',holds:[],source:''}:null;}
