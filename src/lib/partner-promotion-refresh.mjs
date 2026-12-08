/** Later dated dealer offer guidance; separate from frozen research and base rate schedules.
 * These are eligibility-dependent incentives, never a lower recurring rate or a ZIP-level promise.
 */
const records={
 frontier:{headline:'Eligible new fiber customers: two months of service on us',conditions:'October 27 partner guide and November 13 expansion notice: qualifying new fiber accounts, including eligible copper-to-fiber and voice-only upgrades. Offer is lead-list/address dependent; verify eligibility in the order flow. No automatic credit is assumed in the listed monthly rates. Terms and taxes may apply. The guide describes a four- or five-year price guarantee by qualifying tier; confirm the guarantee for the selected plan.',sourceUrl:'https://frontier.com/why-frontier/get-fiber',reviewedOn:'2026-12-03',guideDate:'2026-10-27',reviewBy:'2026-12-31'},
 'verizon-fios':{headline:'Eligible new Fios customers: two months of service on us',conditions:'November 5 partner guide: qualifying customers receive service credits on bills three and four after paying the first bill and maintaining an eligible account in good standing, with balance below $50. One per account; excludes taxes, fees and optional equipment. Confirm eligibility and current offer in the order flow. Published eligible 300/500 Mbps tiers have a three-year price guarantee; 1 Gig and higher have a five-year guarantee.',sourceUrl:'https://www.verizon.com/support/verizon-internet-2-months-on-us-faqs/',reviewedOn:'2026-12-03',guideDate:'2026-11-05',reviewBy:'2026-12-31'}
};
export const partnerPromotion=slug=>records[slug]||null;
export function refreshPartnerEvidence(programs){
 const next={...programs};
 for(const [id,promo] of Object.entries(records)){
  const prev=programs[id];if(!prev)throw Error('Missing promotion program '+id);
  next[id]={...prev,publicTerms:id==='frontier'?'Listed rates include $10 AutoPay discount with qualifying billing and service. Taxes and fees additional. Later partner guidance describes four- or five-year price guarantees by eligible tier; confirm plan and address.':'Listed rates include $10 AutoPay and paperless billing discount. Regional, mobile bundle and address eligibility may affect price. Confirm applicable price guarantee.',promotions:[...prev.promotions,promo]};
 }
 return next;
}
export function refreshedApprovedDetails(details){
 // Replace the superseded October 26 guarantee sentence, retain the approved billing/equipment disclosures.
 const next={...details};next.frontier=(details.frontier||[]).map(s=>s.title==='Promotional terms'?{title:s.title,paragraphs:['The later October 27 partner guide describes a four- or five-year price guarantee on eligible tiers. Confirm the specific plan, address and current promotional terms. The November 4 reward-card offer has ended; no reward-card amount is promised. Separate eligible gift-card offers may carry their own cancellation terms.']}:s);return next;
}
