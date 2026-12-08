import {isAdvertisedPrice,lowestAdvertisedPlan} from './him-budget-plans.mjs';
const positive=n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
export function fastestFixedPlan(p){return [...p.plans].filter(o=>positive(o.speed)&&!o.speedEvidence).sort((a,b)=>b.speed-a.speed||(isAdvertisedPrice(a.promoPrice)?a.promoPrice:Infinity)-(isAdvertisedPrice(b.promoPrice)?b.promoPrice:Infinity))[0]??null;}
export const flexibleServicePlan=o=>/no annual contract|no annual commitment|no contract|month.to.month/i.test(o.contract||'');
export function flexibleEntryPlan(p){return lowestAdvertisedPlan({...p,plans:p.plans.filter(flexibleServicePlan)});}
export function listedTierRange(providers,lo,hi){const rates=providers.flatMap(p=>p.plans).filter(o=>!o.speedEvidence&&positive(o.speed)&&o.speed>=lo&&o.speed<=hi&&isAdvertisedPrice(o.promoPrice)).map(o=>o.promoPrice);return rates.length?{min:Math.min(...rates),max:Math.max(...rates),count:rates.length}:null;}
