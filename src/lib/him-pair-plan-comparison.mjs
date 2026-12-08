import {isAdvertisedPrice} from './him-budget-plans.mjs';
/** Compare only exact shared fixed download tiers. Keep every eligible priced plan per tier.
 * Scope and offer terms remain attached to each record; no automatic winner. */
export function sharedFixedTiers(a,b){
 const groups=p=>{const m=new Map();for(const o of p.plans){if(!Number.isFinite(o.speed)||o.speed<=0||o.speedEvidence)continue;const rows=m.get(o.speed)||[];rows.push(o);m.set(o.speed,rows);}return m;};
 const A=groups(a),B=groups(b);
 return [...A.keys()].filter(s=>B.has(s)).sort((x,y)=>x-y).map(speed=>({speed,a:A.get(speed),b:B.get(speed)}));
}
export function listedRateDifference(plan){return isAdvertisedPrice(plan.price)&&isAdvertisedPrice(plan.promoPrice)&&plan.price>plan.promoPrice?Math.round((plan.price-plan.promoPrice)*100)/100:null;}
