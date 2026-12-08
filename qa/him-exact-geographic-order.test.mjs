import test from 'node:test';import assert from 'node:assert/strict';
import {guideOfferFact,eligibleZipOrder,applyScopedOrderActions} from '../src/lib/client/geographic-selection.mjs';
const offer={name:'Fiber 500',monthlyPrice:45,downloadMbps:500,priceScope:'published-guide',priceNote:'With AutoPay',uploadMbps:500,regularPrice:65};
const market={zip:'12345',providers:[{slug:'fiber',offers:[offer]}],wirelessOptions:[{slug:'starlink',offers:[]}]};
test('same name does not establish identical terms, rate or speed',()=>{
 assert(eligibleZipOrder(market,'fiber',offer.name,guideOfferFact(offer)));
 for(const [key,value] of Object.entries({monthlyPrice:49,priceScope:'regional-example',priceNote:'Other conditions',downloadMbps:300,uploadMbps:100,regularPrice:75})){
  assert(!eligibleZipOrder(market,'fiber',offer.name,guideOfferFact({...offer,[key]:value})),key);
 }
 assert(!eligibleZipOrder(market,'missing',offer.name,guideOfferFact(offer)));
 assert(!eligibleZipOrder(market,'fiber','Unknown plan'));
 assert(eligibleZipOrder(market,'starlink'));
});
test('comparison actions narrow to actual service ZIP or become a results link',()=>{
 const mk=(data)=>({dataset:{...data},href:'#get-connected',textContent:'Order',removeAttribute(){},setAttribute(k,v){this[k]=v;}});
 const matching=mk({signupProvider:'fiber',signupPlan:offer.name,guideOffer:guideOfferFact(offer)});
 const mismatched=mk({signupProvider:'fiber',signupPlan:offer.name,guideOffer:guideOfferFact({...offer,priceNote:'Other terms'})});
 const handoff=mk({providerHandoff:'starlink'});handoff.href='https://starlink.com/residential';
 const unrelated=mk({signupProvider:'missing'});const inside=mk({signupProvider:'fiber'});
 applyScopedOrderActions({querySelectorAll:()=>[matching,mismatched,handoff,unrelated,inside]},{contains:a=>a===inside},market);
 assert.equal(matching.dataset.marketZip,'12345');assert.equal(matching.dataset.signupPlan,offer.name);
 for(const a of [mismatched,unrelated]){assert.equal(a.href,'#local-offer-entry');assert.equal(a.dataset.signupProvider,undefined);assert.equal(a.dataset.guideOffer,undefined);assert.equal(a.textContent,'See plans in ZIP 12345');}
 assert.equal(handoff.href,'https://starlink.com/residential');assert.equal(handoff.dataset.signupProvider,undefined);assert.equal(inside.dataset.marketZip,undefined);
});
