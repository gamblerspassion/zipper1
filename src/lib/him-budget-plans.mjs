/** Budget listing: numeric advertised monthly prices only; no inferred offer. */
export const isBudgetPrice = price => typeof price === 'number' && Number.isFinite(price) && price > 0 && price <= 50;
export function budgetPlans(providers) {
  return providers.flatMap(provider => provider.plans.filter(plan => isBudgetPrice(plan.promoPrice))
    .map(plan => ({provider, plan})))
    .sort((a,b) => a.plan.promoPrice-b.plan.promoPrice);
}
