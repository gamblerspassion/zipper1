/** Server-side source projection. Advertised guide rates and actual offer conditions, not live address quotes. */
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const source=JSON.parse(readFileSync(resolve(process.cwd(),'src/data/commercial/fin-wired-offer-evidence.json'),'utf8'));
const approved=JSON.parse(readFileSync(resolve(process.cwd(),'src/data/commercial/partner-approved-offers.json'),'utf8'));
import {refreshPartnerEvidence} from './partner-promotion-refresh.mjs';
export const finOfferEvidence=refreshPartnerEvidence({...source.programs,...approved.programs});
const optimumCable={name:'Internet 500 Mbps',downloadMbps:500,monthlyUsd:null};
const publicRecord=r=>({headline:r.headline,conditions:r.conditions});
export function programEvidence(program){
 const e=finOfferEvidence[program];if(!e)throw Error('Missing FIN wired program '+program);
 return {contract:e.contract.headline,contractTerms:e.contract.conditions,bundles:e.bundles.map(publicRecord),promotions:e.promotions.map(publicRecord),additionalFiber:e.additionalFiber.map(publicRecord)};
}
export function guideOffers(p,mask,rule=0,state=''){
 const e=finOfferEvidence[p.program];if(!e)throw Error('Missing FIN guide '+p.program);
 const mixed=['spectrum','xfinity'].includes(p.slug);
 const fiber=Boolean(mask&1),cable=Boolean(mask&2);
 if(!fiber&&!cable)return [];
 const contract=programEvidence(p.program);
 const create=(plan,technology,scope,note)=>({name:plan.name,downloadMbps:plan.downloadMbps,technology,monthlyPrice:plan.monthlyUsd,priceScope:scope,priceNote:note,contract:contract.contract,contractTerms:contract.contractTerms,features:[contract.contract],checkout:{provider:p.slug,plan:plan.name}});
 // The imported cable promotion is not in the approved October schedule.
 // Preserve the cable request option without advertising an unapproved rate.
 if(p.slug==='optimum'&&!fiber&&cable){
  return [create(optimumCable,'cable','select-market','Check cable plan pricing for your service address.')];
 }
 if(!mixed&&!fiber)return [];
 const stateExample=e.states.length>0&&state&&!e.states.includes(state);
 return e.plans.map(o=>create(o,mixed?null:'fiber',o.marketSpecificPromotion?'select-market':stateExample?'regional-example':'published-guide',
  (o.marketSpecificPromotion?'Select qualifying markets only. ':stateExample?'Published regional example; local rates may differ. ':'')+e.publicTerms));
}
export function priceHeadline(offers){
 const standard=offers.filter(o=>o.priceScope==='published-guide');
 const candidates=(standard.length?standard:offers).filter(o=>Number.isFinite(o.monthlyPrice)&&o.monthlyPrice>0);
 const best=candidates.reduce((a,o)=>!a||o.monthlyPrice<a.monthlyPrice?o:a,null);
 return best?{startingPrice:best.monthlyPrice,startingPriceScope:best.priceScope,startingPriceNote:best.priceNote}:{startingPrice:null,startingPriceScope:offers[0]?.priceScope??null,startingPriceNote:offers[0]?.priceNote??null};
}
export function guideCheckoutPlans(p){const e=finOfferEvidence[p.program];if(!e)throw Error('Missing FIN guide '+p.program);return [...e.plans,...(p.slug==='optimum'?[optimumCable]:[])].map(o=>({name:o.name,speed:o.downloadMbps}));}
export function guidePlanNames(p){return guideCheckoutPlans(p).map(o=>o.name);}
