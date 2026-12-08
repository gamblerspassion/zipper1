/** Keep area-wide explanatory content while narrowing actionable orders to the selected service ZIP. */
/** Only compare facts common to both the compiled ZIP lookup and the area projection. */
export const guideOfferFact=o=>JSON.stringify([o.name,o.monthlyPrice??null,o.downloadMbps??null,o.priceScope??null,o.priceNote??null,o.uploadMbps??null,o.regularPrice??null]);
export function eligibleZipOrder(result,provider,plan,guideFact){
 if(!result||!provider)return false;
 const p=[...(result.providers||[]),...(result.wirelessOptions||[])].find(p=>p.slug===provider);
 if(!p)return false;
 if(!plan)return !guideFact;
 const exact=p.offers.find(o=>o.name===plan);
 return !!exact&&(!guideFact||guideOfferFact(exact)===guideFact);
}
export function applyScopedOrderActions(doc,root,result){
 if(!result)return;
 for(const a of doc.querySelectorAll('a[data-signup-provider],a[data-provider-handoff]')){
  if(root.contains(a))continue;
  const provider=a.dataset.signupProvider||a.dataset.providerHandoff;
  if(!provider)continue;
  if(eligibleZipOrder(result,provider,a.dataset.signupPlan,a.dataset.guideOffer)){
   if(a.dataset.signupProvider)a.dataset.marketZip=result.zip;
   continue;
  }
  // Area-wide comparison evidence stays visible; an incompatible plan is not an exact ZIP order.
  a.href='#local-offer-entry';a.removeAttribute('target');a.removeAttribute('rel');
  for(const key of ['signupProvider','signupPlan','guideOffer','marketZip','providerHandoff','signupModal','openModal','event','eventCategory','eventLabel'])delete a.dataset[key];
  a.textContent='See plans in ZIP '+result.zip;
  a.setAttribute('aria-label','See available plans in ZIP '+result.zip);
 }
}
