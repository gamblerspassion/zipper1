import test from 'node:test';import assert from 'node:assert/strict';
import {comparisonRows} from '../src/lib/him-geographic-comparison.mjs';
import {listTemplatePaths,getTemplateMarket} from '../src/lib/template-market.mjs';
import {listRecoveredCityPaths} from '../src/lib/recovered-city-shopping.mjs';
import {localBuyingHighlights} from '../src/lib/local-buying-highlights.mjs';
test('entry and highest tier retain separate prices, scopes, exact plan and order',()=>{
 const a={name:'Entry',monthlyPrice:30,downloadMbps:100,priceScope:'published-guide',priceNote:'A'};
 const b={name:'Gig',monthlyPrice:70,downloadMbps:1000,priceScope:'published-guide',priceNote:'B'};
 const c={name:'Conditional',monthlyPrice:20,downloadMbps:300,priceScope:'select-market',priceNote:'C'};
 const d={name:'Typical',monthlyPrice:10,downloadMbps:2000,speedEvidence:{kind:'typical-range'}};
 const quote={name:'Quote',monthlyPrice:null,downloadMbps:500};
 const p={slug:'a',offers:[a,b,c,d],startingPrice:30,startingPriceScope:'published-guide',startingPriceNote:'A'};
 const q={slug:'b',offers:[quote]};
 const [x,y]=comparisonRows([p,q]);
 assert.equal(x.provider,p);assert.equal(x.entry,a);assert.equal(x.fastest,b);assert.equal(y.entry,null);assert.equal(y.fastest,quote);
 assert.equal(comparisonRows([]).length,0);
});
test('every primary template market preserves provider order, headline facts and all underlying offers',()=>{
 const counts={};
 for(const family of ['state','city','neighborhood','zip']){
  counts[family]=0;
  for(const path of new Set([...listTemplatePaths(family),...(family==='city'?listRecoveredCityPaths():[])])){
   const m=getTemplateMarket(path);if(!m)continue;
   const rows=comparisonRows(m.providers);
   assert.deepEqual(rows.map(x=>x.provider),m.providers,path);
   for(const {provider,entry,fastest} of rows){
    if(entry){assert(provider.offers.includes(entry),path);assert.equal(entry.monthlyPrice,provider.startingPrice,path);assert.equal(entry.priceScope,provider.startingPriceScope,path);assert.equal(entry.priceNote,provider.startingPriceNote,path);}
    else assert.equal(provider.startingPrice,null,path);
    if(fastest){assert(provider.offers.includes(fastest),path);assert.equal(fastest.downloadMbps,Math.max(...provider.offers.filter(o=>!o.speedEvidence&&Number.isFinite(o.downloadMbps)&&o.downloadMbps>0).map(o=>o.downloadMbps)),path);}
   }
   const h=localBuyingHighlights(m.providers);
   for(const r of [h.entry,h.gigabit,h.fiberEntry].filter(Boolean))assert(m.providers.some(p=>p.slug===r.slug&&p.offers.includes(r.offer)),path);
   if(h.gigabit)assert.equal(h.gigabit.offer.downloadMbps,1000,path);
   counts[family]++;
  }
  assert(counts[family]>0,family);
 }
 console.log('PRIMARY_TEMPLATE_COUNTS',JSON.stringify(counts));
});
