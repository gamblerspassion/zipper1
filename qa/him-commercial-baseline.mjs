// Run from reconstructed application root: node ../qa/him-commercial-baseline.mjs
// No external requests; compiled public shopping data read from disk.
// Intentionally independent of the legacy publication ledger or historical redirects.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const mod=p=>import(pathToFileURL(resolve(p)).href);
const {getZipMarket,listZipCodes}=await mod('src/lib/commercial-market.mjs');
const {getSupplementalMarket}=await mod('src/lib/supplemental-market.mjs');
const {lookupZip,setMarketOrderAction}=await mod('src/lib/client/static-market.mjs');
const {checkMarketSelection}=await mod('src/lib/client/checkout-selection.mjs');
const {providerHandoffUrl}=await mod('src/lib/provider-handoff.mjs');
const {toSignupCatalog}=await mod('src/lib/market-view.mjs');
const originalFetch=globalThis.fetch;
const shards=new Map();
globalThis.fetch=async url=>{assert.match(url,/^\/data\/markets\/zip-\d{3}\.json$/);let d=shards.get(url);if(!d){try{d=JSON.parse(readFileSync('public'+url,'utf8'));shards.set(url,d);}catch(e){if(e.code==='ENOENT')return {status:404,ok:false};throw e;}}return {ok:true,status:200,json:async()=>d};};
const counts={zipRecords:0,wiredAndSupplemental:0,wiredOnly:0,supplementalOnly:0,neither:0,agentEligible:0,externalOnly:0,wiredPairs:0,supplementalPairs:0,internalPlans:0,externalPlans:0};
const byProvider={};
const fields=o=>[o.name,o.downloadMbps,o.monthlyPrice,o.priceNote,o.technology,o.contract,o.priceScope,o.contractTerms??null,o.uploadMbps??null,o.regularPrice??null,o.dataCap??null,o.features??[]];
try{
 for(const zip of listZipCodes().sort()){
  const wired=getZipMarket(zip),extra=getSupplementalMarket([zip]),m=await lookupZip(zip);
  assert(m,`Missing compiled lookup for ${zip}; run npm run build or compile-static-lookup.mjs first`);
  assert.deepEqual([m.zip,m.name,m.state],[zip,wired.name,wired.state]);
  assert.deepEqual(m.providers.map(p=>p.slug),wired.providers.map(p=>p.slug),zip);
  assert.deepEqual(m.wirelessOptions.map(p=>p.slug),extra.map(p=>p.slug),zip);
  counts.zipRecords++;counts.wiredPairs+=m.providers.length;counts.supplementalPairs+=m.wirelessOptions.length;
  counts[m.providers.length?m.wirelessOptions.length?'wiredAndSupplemental':'wiredOnly':m.wirelessOptions.length?'supplementalOnly':'neither']++;
  const all=[...m.providers,...m.wirelessOptions],catalog=toSignupCatalog(all);
  if(catalog.length)counts.agentEligible++;else if(all.length)counts.externalOnly++;
  assert.equal(catalog.length,all.filter(p=>!providerHandoffUrl(p.slug)).length);
  for(const [actual,expected] of [[m.providers,wired.providers],[m.wirelessOptions,extra]]){
   for(let i=0;i<actual.length;i++){
    const p=actual[i],e=expected[i];byProvider[p.slug]=(byProvider[p.slug]||0)+1;
    assert.equal(p.price,e.startingPrice,zip+' '+p.slug);assert.deepEqual(p.offers.map(fields),e.offers.map(fields),zip+' '+p.slug);
    assert(p.offers.length>0);assert.equal(checkMarketSelection(m,p.slug,'__invalid_plan__').ok,false);
    for(const o of p.offers){const a={dataset:{}};setMarketOrderAction(a,p.slug,zip,o.name);const handoff=providerHandoffUrl(p.slug);
     if(handoff){assert.equal(a.href,handoff);assert.equal(a.target,'_blank');assert.equal(a.dataset.signupProvider,undefined);assert.equal(checkMarketSelection(m,p.slug,o.name).ok,false);counts.externalPlans++;}
     else{assert.equal(a.dataset.marketZip,zip);assert.equal(a.dataset.signupProvider,p.slug);assert.equal(a.dataset.signupPlan,o.name);assert.equal(checkMarketSelection(m,p.slug,o.name).ok,true);counts.internalPlans++;}
    }
   }
  }
  assert.equal(checkMarketSelection(m,'__invalid_provider__','__invalid_plan__').ok,false);
 }
 for(const zip of ['00000','abcde','123','99999'])assert.equal(await lookupZip(zip),null,zip);
 assert.equal(counts.zipRecords,counts.wiredAndSupplemental+counts.wiredOnly+counts.supplementalOnly+counts.neither);
 assert.equal(counts.zipRecords,counts.agentEligible+counts.externalOnly+counts.neither);
 console.log(JSON.stringify({counts,byProvider},null,2));
}finally{globalThis.fetch=originalFetch;}
