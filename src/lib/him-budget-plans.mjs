/** Numeric advertised monthly prices only; no inference from the regular rate. */
export const isAdvertisedPrice = price => typeof price === 'number' && Number.isFinite(price) && price > 0;
export const isBudgetPrice = (price, ceiling=50) => isAdvertisedPrice(price) && price <= ceiling;
export function budgetPlans(providers, ceiling=50) {
  return providers.flatMap(provider => provider.plans.filter(plan => isBudgetPrice(plan.promoPrice,ceiling))
    .map(plan => ({provider, plan})))
    .sort((a,b) => a.plan.promoPrice-b.plan.promoPrice);
}
export function lowestAdvertisedPlan(provider) {
 const valid=provider.plans.filter(o=>isAdvertisedPrice(o.promoPrice));
 const guide=valid.filter(o=>!o.priceScope||o.priceScope==='published-guide');
 return [...(guide.length?guide:valid)].sort((a,b)=>a.promoPrice-b.promoPrice)[0]??null;
}
