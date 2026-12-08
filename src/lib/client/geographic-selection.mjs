/** Keep area-wide explanatory content while narrowing actionable orders to the selected service ZIP. */
export function eligibleZipOrder(result,provider,plan){
 if(!result||!provider)return false;
 const p=[...(result.providers||[]),...(result.wirelessOptions||[])].find(p=>p.slug===provider);
 return !!p&&(!plan||p.offers.some(o=>o.name===plan));
}
export function applyScopedOrderActions(doc,root,result){
 if(!result)return;
 for(const a of doc.querySelectorAll('a[data-signup-provider],a[data-provider-handoff]')){
  if(root.contains(a))continue;
  const provider=a.dataset.signupProvider||a.dataset.providerHandoff;
  if(!provider)continue;
  if(eligibleZipOrder(result,provider,a.dataset.signupPlan)){
   if(a.dataset.signupProvider)a.dataset.marketZip=result.zip;
   continue;
  }
  // Area-wide comparison evidence stays visible; an incompatible plan is not an exact ZIP order.
  a.href='#local-offer-entry';a.removeAttribute('target');a.removeAttribute('rel');
  for(const key of ['signupProvider','signupPlan','marketZip','providerHandoff','signupModal','openModal','event','eventCategory','eventLabel'])delete a.dataset[key];
  a.textContent='See plans in ZIP '+result.zip;
  a.setAttribute('aria-label','See available plans in ZIP '+result.zip);
 }
}
