/** Source-level acceptance of compiled public shopping data. Does not submit orders or build HTML. */
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {getZipMarket,listZipCodes,getCheckoutCatalog} from '../src/lib/commercial-market.mjs';
import {getSupplementalMarket,getSupplementalMask} from '../src/lib/supplemental-market.mjs';
import {toSignupCatalog} from '../src/lib/market-view.mjs';
import {checkMarketSelection} from '../src/lib/client/checkout-selection.mjs';
import {lookupZip,setMarketOrderAction} from '../src/lib/client/static-market.mjs';
import {providerHandoffUrl} from '../src/lib/provider-handoff.mjs';
import {postalShoppingUrl,routeScope} from '../src/lib/geographic-scope.mjs';
import {shoppingDestination} from '../src/lib/client/zip-routing.mjs';
import {listRenderablePaths} from '../src/lib/seo-publication.mjs';
const dir='public/data/markets/',read=f=>JSON.parse(readFileSync(dir+f,'utf8'));
let shard='',data;globalThis.fetch=async url=>{const f=url.split('/').at(-1);if(f!==shard){shard=f;data=read(f);}return {ok:true,status:200,json:async()=>data};};
const national=[...getCheckoutCatalog(),...toSignupCatalog(getSupplementalMarket(listZipCodes()))];
const catalog=new Map(national.map(p=>[p.slug,new Set(p.plans.map(o=>o.name))]));
const counts={zipRecords:0,wiredProviderZipPairs:0,supplementalProviderZipPairs:0,wiredPlanHandoffs:0,wirelessPlanHandoffs:0,directPlanHandoffs:0,unpricedProviderZipPairs:0,preferredGeographicDestinations:0,fallback:0};
const zips=listZipCodes().sort(),known=new Set(zips),renderable=new Set(listRenderablePaths());
const compiled=new Set();for(const f of readdirSync(dir).filter(f=>/^zip-\d{3}\.json$/.test(f)))for(const z of Object.keys(read(f).rows)){assert.ok(known.has(z)&&!compiled.has(z),z);compiled.add(z);}
assert.equal(compiled.size,known.size);
const offerFields=o=>[o.name,o.downloadMbps,o.monthlyPrice,o.priceNote,o.technology,o.contract,o.priceScope,o.contractTerms??null,o.uploadMbps??null,o.regularPrice??null,o.dataCap??null,o.features??[]];
let geoFile='',geo;
const loader=async f=>{if(geoFile!==f){geoFile=f;try{geo=read(f);}catch(e){if(e.code!=='ENOENT')throw e;geo=null;}}return geo;};
for(const zip of zips){
 const m=await lookupZip(zip),w=getZipMarket(zip),s=getSupplementalMarket([zip]);
 assert.equal(m.zip,zip);assert.equal(m.name,w.name);assert.equal(m.state,w.state);
 assert.deepEqual(m.providers.map(p=>p.slug),w.providers.map(p=>p.slug),zip);
 assert.deepEqual(m.wirelessOptions.map(p=>p.slug),s.map(p=>p.slug),zip);
 assert.equal(data.rows[zip][3],getSupplementalMask(zip));
 for(const [options,expected,supplemental] of [[m.providers,w.providers,false],[m.wirelessOptions,s,true]]){
  for(let i=0;i<options.length;i++){const p=options[i],e=expected[i];counts[supplemental?'supplementalProviderZipPairs':'wiredProviderZipPairs']++;
   assert.deepEqual(p.offers.map(offerFields),e.offers.map(offerFields),zip+' '+p.slug);
   assert.equal(p.price,e.startingPrice);if(!p.offers.length)counts.unpricedProviderZipPairs++;
   const handoff=providerHandoffUrl(p.slug);assert.equal(checkMarketSelection(m,p.slug,'__invalid_plan__').ok,false);
   for(const o of p.offers){const a={dataset:{}};setMarketOrderAction(a,p.slug,zip,o.name);
    if(handoff){assert.equal(a.href,handoff);assert.equal(a.target,'_blank');assert.equal(a.dataset.signupProvider,undefined);assert.equal(checkMarketSelection(m,p.slug,o.name).ok,false);counts.directPlanHandoffs++;}
    else{assert.ok(catalog.get(p.slug)?.has(o.name),p.slug+' '+o.name);assert.equal(a.dataset.marketZip,zip);assert.equal(a.dataset.signupProvider,p.slug);assert.equal(a.dataset.signupPlan,o.name);assert.equal(checkMarketSelection(m,p.slug,o.name).ok,true);counts[supplemental?'wirelessPlanHandoffs':'wiredPlanHandoffs']++;}
   }
  }
 }
 assert.equal(checkMarketSelection(m,'__invalid_provider__','__invalid_plan__').ok,false);
 const destination=await shoppingDestination(zip,loader);assert.equal(destination,postalShoppingUrl(zip),zip);const u=new URL(destination,'https://internet-4-all.com');assert.equal(u.searchParams.get('zip'),zip);
 if(u.pathname==='/zip-results/')counts.fallback++;else{const p=u.pathname.replace(/\/$/,'');assert.ok(renderable.has(p),p);assert.ok(routeScope(p).zips.includes(zip),p+' '+zip);counts.preferredGeographicDestinations++;}
 counts.zipRecords++;
}
assert.equal(counts.zipRecords,41209);assert.equal(counts.wiredProviderZipPairs,26283);assert.equal(counts.wiredPlanHandoffs,94411);assert.equal(counts.preferredGeographicDestinations+counts.fallback,counts.zipRecords);console.log(JSON.stringify(counts,null,2));
