// Run from reconstructed application root. No network or production writes.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const mod=p=>import(pathToFileURL(resolve(p)).href);
const {listTemplatePaths,listStateShoppingCityPaths,isTemplatePath}=await mod('src/lib/template-market.mjs');
const {getRouteRecord}=await mod('src/lib/geographic-routes.mjs');
const {listRenderablePaths,getSeoDisposition}=await mod('src/lib/seo-publication.mjs');
const {listZipCodes,getZipEvidence}=await mod('src/lib/commercial-market.mjs');
const {postalNavigation,routeScope,postalShoppingUrl}=await mod('src/lib/geographic-scope.mjs');
const {preferredGuide}=await mod('src/lib/client/zip-routing.mjs');
const {getSupplementalMarket}=await mod('src/lib/supplemental-market.mjs');
const routes=new Set(listRenderablePaths());
const counts={cityDirectoryLinks:0,recoveredCityLinks:0,postalRecords:0,city:0,neighborhood:0,zip:0,fallback:0,supplementalOnlyZipGuides:0};
for(const p of listTemplatePaths('state')){
 const state=getRouteRecord(p).state;
 for(const path of listStateShoppingCityPaths(state)){
  assert(routes.has(path),`Unrenderable directory link ${path}`);
  const r=getRouteRecord(path);assert.equal(r.state,state,path);assert.equal(r.family,'city',path);
  counts.cityDirectoryLinks++;if(!isTemplatePath(path))counts.recoveredCityLinks++;
 }
}
for(const z of listZipCodes()){
 const n=postalNavigation(z),p=preferredGuide(n),u=new URL(postalShoppingUrl(z),'https://example.test');
 assert.equal(u.origin,'https://example.test',z);assert.equal(u.searchParams.get('zip'),z);counts.postalRecords++;
 if(!p){assert.equal(u.pathname,'/zip-results/',z);counts.fallback++;continue;}
 assert(routes.has(p),`Unrenderable preferred guide ${p}`);const s=routeScope(p);
 assert(s.zips.includes(z),z);assert.equal(s.state,n.state,z);assert.equal(u.pathname,p+'/',z);
 assert(['INDEX','NOINDEX_FOLLOW'].includes(getSeoDisposition(p).decision),p);
 assert(['city','neighborhood','zip'].includes(s.family),p);counts[s.family]++;
 if(s.family==='zip'){
  assert.deepEqual(s.zips,[z]);
  if(!getZipEvidence(z).length){assert(getSupplementalMarket([z]).length>0,`No commercial evidence for ${z}`);counts.supplementalOnlyZipGuides++;}
 }
}
assert.equal(counts.postalRecords,counts.city+counts.neighborhood+counts.zip+counts.fallback);
console.log(JSON.stringify(counts,null,2));
