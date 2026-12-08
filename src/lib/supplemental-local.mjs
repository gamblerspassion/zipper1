/** Build-only local evidence and release candidates. Never imported by browser scripts. */
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {resolve} from 'node:path';
import {getAssociatedMarket,getStateMarket,getZipEvidence,getCommercialGeography} from './commercial-market.mjs';
import {supplementalProvider,supplementalOffers} from './supplemental-catalog.mjs';
import {getSupplementalMask} from './supplemental-market.mjs';
function read(name){const f=JSON.parse(readFileSync(resolve('src/data/commercial',name),'utf8'));if(f.schema!==2)throw Error('Invalid supplemental evidence');return JSON.parse(gunzipSync(Buffer.from(f.data??f.parts.map(p=>JSON.parse(readFileSync(resolve('src/data/commercial',p),'utf8')).data).join(''),'base64')));}
const data=read('supplemental-local-city-v2.json'), zdata=read('supplemental-local-zcta-v2.json');
const {cities,states,paths}=data;const rows=zdata.rows;
export const SOURCE=zdata.source;
export const SUPPLEMENTAL_SLUGS=['att-air','starlink','tmobile-5g'];
const bits=[1,2,8], stateBySlug=new Map(Object.entries(states).map(([st,v])=>[v[1],st]));
const normalize=p=>String(p).replace(/\/+$/,'')||'/';
const byState=new Map();for(const [p,r] of Object.entries(cities)){const a=byState.get(r[1])||[];a.push([p,r]);byState.set(r[1],a);}
for(const a of byState.values())a.sort((a,b)=>a[1][0].localeCompare(b[1][0])||a[0].localeCompare(b[0]));
const stateMarkets=new Map(),statCache=new Map();
function stateMarket(st){if(!stateMarkets.has(st))stateMarkets.set(st,getStateMarket(st));return stateMarkets.get(st);}
export function listSupplementalExpansionPaths(){return Object.keys(paths);}
export function getSupplementalExpansionFamily(path){return paths[normalize(path)]??null;}
export function listSupplementalNewCityRecords(){return Object.entries(cities).filter(([,v])=>v[5]).map(([path,v])=>({path,name:v[0],state:v[1],population:v[2],zips:v[3]}));}
export function expansionStateDirectory(){return Object.entries(states).map(([state,[name,slug]])=>({state,name,path:'/internet-providers/'+slug})).sort((a,b)=>a.name.localeCompare(b.name));}
export function expansionCityLinks(state,provider=null){const bit=provider?bits[SUPPLEMENTAL_SLUGS.indexOf(provider)]:null;return (byState.get(state)||[]).filter(([,r])=>!provider||Boolean(r[4]&bit)).map(([p,r])=>({name:r[0],state:r[1],population:r[2],path:provider?'/provider/'+provider+'/'+p.split('/').at(-1):p,family:provider?'provider-city':'city'})).filter(x=>!provider||paths[x.path]);}
export function expansionProviderStateLinks(provider){return Object.entries(states).map(([state,[name,slug]])=>({name,state,path:'/provider/'+provider+'/'+slug})).filter(x=>paths[x.path]).sort((a,b)=>a.name.localeCompare(b.name));}
export function expansionLinksForMarket(path){const p=normalize(path),last=p.split('/').at(-1);if(!p.startsWith('/internet-providers/'))return [];return SUPPLEMENTAL_SLUGS.map(slug=>({name:supplementalProvider(slug).name,path:'/provider/'+slug+'/'+last,slug})).filter(x=>paths[x.path]);}
export function supplementalZipEvidence(zip){const row=rows[zip];if(!row)return null;return {zip,estimatedLocations:row[0],providers:SUPPLEMENTAL_SLUGS.map((slug,i)=>({slug,modeledLocations:row[i+1][0],modeled10020:row[i+1][1]})).filter(p=>p.modeledLocations>0),wired:row[4].map(([name,technology,modeledLocations,modeled10020])=>({name,technology:technology===50?'Fiber':'Cable',modeledLocations,modeled10020})),wiredReporterCount:row[5],wirelessReporterCount:row[6],strongWired:!!row[7]};}
function stats(zips){const evidence=zips.filter(z=>rows[z]);return {associatedZips:zips.length,evidenceZips:evidence.length,substantialWiredZips:evidence.filter(z=>rows[z][7]).length,providerCounts:SUPPLEMENTAL_SLUGS.map((slug,i)=>({slug,count:evidence.filter(z=>rows[z][i+1][0]>0).length,atLeast10020:evidence.filter(z=>rows[z][i+1][1]>0).length}))};}
function stateStats(st){if(!statCache.has(st))statCache.set(st,stats(stateMarket(st)?.zips||[]));return statCache.get(st);}
function topWire(zips){const out=new Map();for(const z of zips){const r=rows[z];if(!r)continue;for(const [name,t,total,served] of r[4]){const key=name+'|'+t;const x=out.get(key)||{name,technology:t===50?'Fiber':'Cable',zipCount:0,atLeast10020:0};x.zipCount++;if(served>0)x.atLeast10020++;out.set(key,x);}}return [...out.values()].sort((a,b)=>b.zipCount-a.zipCount||b.atLeast10020-a.atLeast10020||a.name.localeCompare(b.name)).slice(0,8);}
export function supplementalNationalSummary(slug){return expansionProviderStateLinks(slug).map(x=>({...x,zipCount:stateStats(x.state).providerCounts.find(p=>p.slug===slug)?.count||0}));}
export function supplementalGeography(path){
 const p=normalize(path),family=paths[p];if(!['city','state','provider-city','provider-state'].includes(family))return null;
 const seg=p.split('/').slice(1),slug=seg[0]==='provider'?seg[1]:null,last=seg.at(-1),isState=family==='state'||family==='provider-state';
 let name,st,zips,population=null,mask;
 if(isState){st=stateBySlug.get(last);if(!st)throw Error('Missing state identity '+p);name=states[st][0];zips=getCommercialGeography('state',st)?.zips||[];mask=states[st][2];}
 else{const r=cities['/internet-providers/'+last];if(!r)throw Error('Missing city identity '+p);[name,st,population,zips,mask]=r;}
 const statePath='/internet-providers/'+states[st][1],generalPath=isState?statePath:'/internet-providers/'+last;
 return {path:p,family,name,st,zips:[...zips],population,mask,slug,isState,statePath,generalPath};
}
export function supplementalLocalContext(path){
 const p=normalize(path),family=paths[p];if(!family)return null;const seg=p.split('/').slice(1), slug=seg[0]==='provider'||seg[0]==='deals'?seg[1]:null;
 const provider=slug?supplementalProvider(slug):null;
 if(family==='historical-provider'||family==='deals-provider')return {path:p,family,provider,options:[provider],title:provider.name+(family==='deals-provider'?' deals and plan terms':' internet plans and availability'),stateLinks:supplementalNationalSummary(slug)};
 if(family==='comparison'){const options=seg[1].split('-vs-').map(supplementalProvider);if(options.some(x=>!x))throw Error('Invalid supplemental comparison '+p);return {path:p,family,options,title:options.map(x=>x.name).join(' vs ')+' — plans, cost and availability'};}
 const geography=supplementalGeography(p);if(!geography)throw Error('Missing supplemental geography '+p);
 const {name,st,zips,population,mask,isState,statePath,generalPath}=geography;
 const stateName=states[st][0];const location=isState?name:`${name}, ${stateName}`;
 const scope=isState?stateStats(st):stats(zips);
 const options=provider?[provider]:supplementalOffers(mask);const wired=isState?stateMarket(st).providers:getAssociatedMarket(name,st,zips).providers;
 const i=provider?SUPPLEMENTAL_SLUGS.indexOf(provider.slug):-1;
 const displayedZips=isState?[]:[...zips].sort((a,b)=>Number(Boolean(rows[b]?.[i+1]?.[0]))-Number(Boolean(rows[a]?.[i+1]?.[0]))||a.localeCompare(b)).map(z=>({zip:z,evidence:supplementalZipEvidence(z),partners:getZipEvidence(z)}));
 const children=isState?expansionCityLinks(st,provider?.slug??null):expansionLinksForMarket(generalPath);
 return {path:p,family,name,st,stateName,statePath,location,population,scope,options,provider,wired,displayedZips,competitors:topWire(zips),children,generalPath,title:provider?`${provider.name} in ${location} — plans and availability`:`Internet providers in ${location} — compare home internet`,providerLinks:expansionLinksForMarket(generalPath),providerStateLink:provider?'/provider/'+provider.slug+'/'+states[st][1]:null};
}
export function validateSupplementalExpansion(){
 const result={paths:Object.keys(paths).length,providerCities:0,cities:0,states:0,providerStates:0};
 for(const [path,f] of Object.entries(paths)){
  if(!['city','state','provider-city','provider-state','historical-provider','deals-provider','comparison'].includes(f))throw Error('Unknown family '+path);
  if(f==='city'||f==='provider-city'){const v=cities['/internet-providers/'+path.split('/').at(-1)];if(!v||!v[2]||!v[3].length)throw Error('Missing exact city identity '+path);if(f==='provider-city'){const i=SUPPLEMENTAL_SLUGS.indexOf(path.split('/')[2]);if(i<0||!(v[4]&bits[i])||!v[3].some(z=>getSupplementalMask(z)&bits[i]))throw Error('Missing provider evidence '+path);result.providerCities++;}else{if(!v[5])throw Error('Original city duplication '+path);result.cities++;}}
  if(f==='provider-state'){const i=SUPPLEMENTAL_SLUGS.indexOf(path.split('/')[2]),st=stateBySlug.get(path.split('/').at(-1));if(i<0||!st||!(states[st][2]&bits[i])||!(stateStats(st).providerCounts[i].count>0))throw Error('Missing state evidence '+path);result.providerStates++;}
  if(f==='state')result.states++;
 }
 return result;
}
