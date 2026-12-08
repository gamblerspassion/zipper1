import test from 'node:test';import assert from 'node:assert/strict';
import {listSupplementalExpansionPaths,getSupplementalExpansionFamily,supplementalLocalContext} from '../src/lib/supplemental-local.mjs';
import {comparisonRows} from '../src/lib/him-geographic-comparison.mjs';
import {offerDownloadBasis,offerDownloadLabel} from '../src/lib/offer-speed.mjs';
import {routeScope} from '../src/lib/geographic-scope.mjs';
import {providerHandoffUrl} from '../src/lib/provider-handoff.mjs';
test('all supplemental state and city offers retain exact source terms and typical speed distinctions',()=>{
 const counts={city:0,state:0,offers:0,typical:0,starlink:0};
 for(const path of listSupplementalExpansionPaths()){
  const family=getSupplementalExpansionFamily(path);if(!['city','state'].includes(family))continue;
  const c=supplementalLocalContext(path),s=routeScope(path);assert.equal(c.st,s.state,path);counts[family]++;
  const providers=[...c.wired,...c.options];assert.equal(new Set(providers.map(p=>p.slug)).size,providers.length,path);
  const rows=comparisonRows(providers);assert.deepEqual(rows.map(r=>r.provider),providers,path);
  for(const r of rows){const p=r.provider;if(r.entry){assert(p.offers.includes(r.entry),path);assert.equal(r.entry.monthlyPrice,p.startingPrice,path);assert.equal(r.entry.priceNote,p.startingPriceNote,path);assert.equal(r.entry.priceScope,p.startingPriceScope,path);}
   for(const o of p.offers){counts.offers++;if(o.speedEvidence){counts.typical++;assert.equal(offerDownloadBasis(o),'Typical download');assert(offerDownloadLabel(o));}if(p.slug==='starlink'){counts.starlink++;assert(providerHandoffUrl(p.slug)?.startsWith('https://starlink.com/'));}}
  }
 }
 assert(counts.city>0&&counts.state>0&&counts.typical>0&&counts.starlink>0);console.log('SUPPLEMENTAL_GEOGRAPHIC_COUNTS',JSON.stringify(counts));
});
