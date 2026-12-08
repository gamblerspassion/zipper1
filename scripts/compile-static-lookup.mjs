import {writeResearchCardInputs} from './compile-research-card-inputs.mjs';
import {writeNetworkReports} from './compile-network-reports.mjs';
import {writeGeographicNavigation} from './compile-geographic-navigation.mjs';
import {nameGuideIndex,attachNameGuides} from './name-guide-index.mjs';
import {normalizeName as key} from '../src/lib/place-name.mjs';
import {mkdirSync,writeFileSync,rmSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {gzipSync,gunzipSync} from 'node:zlib';
import {getZipMarket,listZipCodes,getCommercialProviders,getCityMarket,listCityRoutes,getNeighborhoodMarket,listNeighborhoodResearchRoutes} from '../src/lib/commercial-market.mjs';
import {getSupplementalMask} from '../src/lib/supplemental-market.mjs';
import {listSupplementalNewCityRecords} from '../src/lib/supplemental-local.mjs';
const root=new URL('../public/data/markets/',import.meta.url),dir=root.pathname;
rmSync(dir,{recursive:true,force:true});mkdirSync(dir,{recursive:true});
const ids=getCommercialProviders(), index=new Map(ids.map((p,i)=>[p.slug,i]));
const shards=new Map(), names=new Map();
const supplementalCoverageEvidence=JSON.parse(readFileSync(new URL('../src/data/research/provider-zip-research.json',import.meta.url),'utf8'));
const supplementalCoverageKeys=[['att-air',1,'fixed_wireless'],['starlink',2,'satellite'],['tmobile-5g',8,'fixed_wireless']];
function supplementalCoverage(zip,mask){const out={};for(const [slug,bit,tech] of supplementalCoverageKeys){if(!(mask&bit))continue;const n=supplementalCoverageEvidence[slug]?.[zip]?.[tech];if(n&&Number.isInteger(n[2])&&Number.isInteger(n[3])&&n[3]>0&&n[2]>=0&&n[2]<=n[3])out[slug]={[tech]:[n[2],n[3]]};}return out;}
function addName(name,state,zips){const n=key(name);if(!n||!zips.length)return;const prefix=n.slice(0,2).padEnd(2,'_');const sh=names.get(prefix)||new Map();const k=n+'|'+state;const v=sh.get(k)||[name,state,new Set()];zips.forEach(z=>v[2].add(z));sh.set(k,v);names.set(prefix,sh);}
const stateCounts=ids.map(()=>({})), stateZips=ids.map(()=>new Map());
for(const zip of listZipCodes()){
 const m=getZipMarket(zip),prefix=zip.slice(0,3),sh=shards.get(prefix)||{};
 sh[zip]=[m.name,m.state,m.providers.map(p=>{const i=index.get(p.slug);stateCounts[i][m.state]=(stateCounts[i][m.state]||0)+1;if(!stateZips[i].has(m.state))stateZips[i].set(m.state,new Set());stateZips[i].get(m.state).add(zip);return [i,p.technologies.includes('fiber')?1+(p.technologies.includes('cable')?2:0):2,p.startingPrice,p.startingPriceNote,p.offers.map(o=>[o.name,o.downloadMbps,o.monthlyPrice,o.priceNote,o.technology,o.contract,o.priceScope,o.contractTerms??null,o.uploadMbps??null,o.regularPrice??null,o.dataCap??null,o.features??[]]),p.startingPriceScope,p.reportedCoverage??{}];}),getSupplementalMask(zip),supplementalCoverage(zip,getSupplementalMask(zip))];shards.set(prefix,sh);addName(m.name,m.state,[zip]);
}
// Include named cities and neighborhood ZIP associations only where the adapter has evidence.
for(const path of listCityRoutes()){const m=getCityMarket(path);if(m)addName(m.name,m.state,m.zips);}
for(const m of listSupplementalNewCityRecords())addName(m.name,m.state,m.zips);
for(const path of listNeighborhoodResearchRoutes()){const m=getNeighborhoodMarket(path);if(m)addName(m.name,m.state,m.zips);}
const metrics={zipRecords:listZipCodes().length,zipShards:shards.size,nameShards:names.size,maxZipGzip:0,maxNameGzip:0,bytes:0};
function write(name,obj,kind){const s=JSON.stringify(obj);writeFileSync(join(dir,name),s);metrics.bytes+=Buffer.byteLength(s);const bytes=gzipSync(s).length;if(kind)metrics[kind]=Math.max(metrics[kind],bytes);}
for(const [prefix,rows] of shards){const groups=[],seen=new Map();const compact={};for(const [zip,[name,state,offers,wirelessMask,wirelessCoverage]] of Object.entries(rows)){const k=JSON.stringify(offers);let id=seen.get(k);if(id===undefined){id=groups.length;groups.push(offers);seen.set(k,id);}compact[zip]=[name,state,id,wirelessMask,wirelessCoverage];}write(`zip-${prefix}.json`,{schema:2,providers:ids,groups,rows:compact},'maxZipGzip');}
const guideNames=nameGuideIndex();
for(const [prefix,rows] of names)write(`name-${prefix}.json`,[...rows.values()].map(([name,state,zips])=>attachNameGuides([name,state,[...zips].sort()],guideNames)).sort((a,b)=>a[0].localeCompare(b[0])||a[1].localeCompare(b[1])),'maxNameGzip');
write('providers.json',ids);
const references=JSON.parse(readFileSync(new URL('../src/data/commercial/provider-directory-references.json',import.meta.url),'utf8'));
write('provider-references.json',references.map(r=>({name:r.name,price:r.price,scope:r.scope,date:r.date,url:r.url,types:r.types,speedKind:r.speedEvidence?.kind,downloadMbps:r.speedEvidence?.downloadMbps,historicalPrice:r.historicalPrice,offerExpiration:r.offerExpiration,planExamples:r.planExamples||[]})));
metrics.networkReportShards = writeNetworkReports(dir);
metrics.researchCardInputs = writeResearchCardInputs(dir);
metrics.geographicNavigation = writeGeographicNavigation(dir);
// Maps are local state-level service-presence graphics, not address-level coverage or percentages.
const shapes=JSON.parse(readFileSync(new URL('../src/data/geography/state-map-paths.json',import.meta.url),'utf8'));
const mapdir=new URL('../public/maps/markets/',import.meta.url).pathname;rmSync(mapdir,{recursive:true,force:true});mkdirSync(mapdir,{recursive:true});
for(const [i,p] of ids.entries()){
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 560" role="img"><title>States with reported ${p.name.replaceAll('&','&amp;')} service</title><rect width="960" height="560" rx="12" fill="#101927"/>${Object.entries(shapes).map(([st,d])=>`<path d="${d}" fill="${stateCounts[i][st]?'#26a8d4':'#334155'}" stroke="#101927" stroke-width=".65" fill-rule="evenodd"><title>${st}: ${stateCounts[i][st]||0} ZIP areas with reported service</title></path>`).join('')}</svg>`;
 writeFileSync(join(mapdir,p.slug+'.svg'),svg);
}
const geometry=JSON.parse(gunzipSync(readFileSync(new URL('../src/data/geography/zcta-map-paths.json.gz',import.meta.url))));
metrics.regionalMapFiles=0;metrics.regionalMapBytes=0;metrics.maxRegionalMapGzip=0;metrics.mappedPositiveZips=geometry.metadata.matchedPositiveZips;
for(const [i,p] of ids.entries())for(const [state,region] of Object.entries(geometry.regions)){
 const matched=stateZips[i].get(state)||new Set();const active=Object.entries(region.zips).filter(([zip])=>matched.has(zip));
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 560" role="img"><title>${p.name.replaceAll('&','&amp;')} — ZIP areas reporting service in ${state}</title><rect width="960" height="560" rx="12" fill="#101927"/><path d="${region.outline}" fill="#334155" fill-rule="evenodd"/>${active.map(([zip,d])=>`<path d="${d}" fill="#26a8d4" fill-rule="evenodd" stroke="#101927" stroke-width=".3"><title>ZIP ${zip}</title></path>`).join('')}<text x="20" y="32" fill="#f8fafc" font-family="sans-serif" font-size="14">${active.length.toLocaleString('en-US')} ZIP areas reporting service</text></svg>`;
 writeFileSync(join(mapdir,p.slug+'-'+state+'.svg'),svg);metrics.regionalMapFiles++;metrics.regionalMapBytes+=Buffer.byteLength(svg);metrics.maxRegionalMapGzip=Math.max(metrics.maxRegionalMapGzip,gzipSync(svg).length);
}
metrics.mapFiles=ids.length+metrics.regionalMapFiles;console.log(JSON.stringify(metrics,null,2));
