import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {transform} from '@astrojs/compiler';
import {lowestAdvertisedPlan,isAdvertisedPrice} from '../src/lib/him-budget-plans.mjs';
import {fastestFixedPlan,flexibleEntryPlan,flexibleServicePlan,listedTierRange} from '../src/lib/him-commercial-guide-plans.mjs';
const pages=['movers','deals','affordable-internet','high-speed-internet','fastest-internet','no-contract-internet','home-internet','best-internet','provider/[slug]','provider/[slug]/[market]','deals/[slug]','compare/[slug]','wireless-internet','bill-analyzer','quiz','speed-test'];
test('changed Astro templates compile with no compiler errors',async()=>{
 for(const page of pages){const filename='src/pages/'+page+'.astro';const source=readFileSync(filename,'utf8');const result=await transform(source,{filename});assert.deepEqual(result.diagnostics.filter(d=>d.severity===1),[],filename);}
});
test('entry offers match approved catalog facts and missing prices are not regular-rate substitutes',()=>{
 const data=JSON.parse(readFileSync('src/data/providers.json','utf8'));
 for(const provider of data.providers){const plan=lowestAdvertisedPlan(provider);assert(provider.plans.includes(plan),provider.slug);assert(isAdvertisedPrice(plan.promoPrice),provider.slug);assert.equal(plan.promoPrice,provider.startingPrice,provider.slug);}
 assert.equal(lowestAdvertisedPlan({plans:[{promoPrice:null,price:20}]}),null);
 const plans=data.providers.flatMap(p=>p.plans).filter(o=>isAdvertisedPrice(o.promoPrice)&&Number.isFinite(o.speed));
 const tiers=[[100,299],[300,499],[500,1000],[1001,Infinity]].map(([lo,hi])=>{const offers=plans.filter(o=>o.speed>=lo&&o.speed<=hi);return {lo,hi,count:offers.length,min:offers.length?Math.min(...offers.map(o=>o.promoPrice)):null,max:offers.length?Math.max(...offers.map(o=>o.promoPrice)):null};});
 assert.equal(tiers.reduce((a,t)=>a+t.count,0),plans.filter(o=>o.speed>=100).length);
 console.log('CATALOG_SPEED_TIER_RANGES',JSON.stringify(tiers));
});
test('unsupported consumer claims and regular price fallbacks absent in changed buying pages',()=>{
 const movers=readFileSync('src/pages/movers.astro','utf8'),deals=readFileSync('src/pages/deals.astro','utf8'),affordable=readFileSync('src/pages/affordable-internet.astro','utf8'),speed=readFileSync('src/pages/high-speed-internet.astro','utf8');
 assert.doesNotMatch(movers,/Exclusive move-in prices|3-5 business days|every option at your new address|best\.promoPrice \|\| best\.price/);
 assert.doesNotMatch(deals,/promoPrice \|\| .*\.price|off internet permanently|regardless of your contract status|pays for itself in 6 months/);
 assert.doesNotMatch(affordable,/Ranked by value/);
 assert.doesNotMatch(speed,/\$40–60\/mo|\$50–75\/mo|\$60–100\/mo|\$80–300\/mo/);
 assert.match(movers,/data-signup-plan=\{best\?\.name\}/);
 assert.match(affordable,/href="\/cheap-internet\/"/);
});

test('speed and flexible-term comparisons preserve exact plans',()=>{const data=JSON.parse(readFileSync('src/data/providers.json','utf8'));for(const p of data.providers){const fastest=fastestFixedPlan(p);assert(p.plans.includes(fastest));assert.equal(fastest.speed,Math.max(...p.plans.map(o=>o.speed)));const flex=flexibleEntryPlan(p);if(flex){assert(p.plans.includes(flex));assert(flexibleServicePlan(flex));}}const plans=[{name:'contract',speed:100,promoPrice:10,contract:'12 month agreement'},{name:'flex',speed:500,promoPrice:40,contract:'No annual contract'},{name:'range',speed:1000,promoPrice:20,speedEvidence:{kind:'typical-range'}}];assert.equal(flexibleEntryPlan({plans}).name,'flex');assert.equal(fastestFixedPlan({plans}).name,'flex');assert.deepEqual(listedTierRange([{plans}],100,1000),{min:10,max:40,count:2});});

import {sharedFixedTiers,listedRateDifference} from '../src/lib/him-pair-plan-comparison.mjs';
test('all catalog pair comparisons preserve exact shared speed and original plan rows',()=>{const {providers}=JSON.parse(readFileSync('src/data/providers.json','utf8'));let pairs=0,tiers=0;for(let i=0;i<providers.length;i++)for(let j=i+1;j<providers.length;j++){const a=providers[i],b=providers[j];const rows=sharedFixedTiers(a,b);const expected=[...new Set(a.plans.map(o=>o.speed))].filter(s=>b.plans.some(o=>o.speed===s)).sort((x,y)=>x-y);assert.deepEqual(rows.map(r=>r.speed),expected);for(const r of rows){assert.deepEqual(r.a,a.plans.filter(o=>o.speed===r.speed));assert.deepEqual(r.b,b.plans.filter(o=>o.speed===r.speed));}pairs++;tiers+=rows.length;}assert.equal(listedRateDifference({price:70,promoPrice:49.99}),20.01);assert.equal(listedRateDifference({price:null,promoPrice:40}),null);assert.equal(listedRateDifference({price:70,promoPrice:null}),null);console.log('PAIR_CATALOG_AUDIT',JSON.stringify({pairs,tiers}));});

test('conversion tools retain shopping actions and exclude invalid rates',()=>{const bill=readFileSync('src/pages/bill-analyzer.astro','utf8'),quiz=readFileSync('src/pages/quiz.astro','utf8'),speed=readFileSync('src/pages/speed-test.astro','utf8'),wireless=readFileSync('src/pages/wireless-internet.astro','utf8');assert.doesNotMatch(bill,/annualSavings/);assert.match(bill,/data-signup-provider/);assert.match(quiz,/data-signup-plan/);assert.match(speed,/received === size/);assert.match(wireless,/<SupplementalShopping options=\{supplemental\}/);assert.doesNotMatch(wireless,/wirelessProviders\.map/);});
