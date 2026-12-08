/** Comparison projection. Preserve catalog order and exact original offer objects.
 * The entry rate follows the source headline and its material terms; the fastest
 * tier is an independent fixed advertised download tier, not a wireless range.
 */
const positive=n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
export function comparisonRows(providers){
 return providers.map(provider=>{
  const offers=provider.offers||[],valid=offers.filter(o=>positive(o.monthlyPrice));
  const published=valid.filter(o=>o.priceScope==='published-guide');
  const headline=valid.find(o=>o.monthlyPrice===provider.startingPrice&&o.priceScope===provider.startingPriceScope&&o.priceNote===provider.startingPriceNote);
  const entry=headline||[...(published.length?published:valid)].sort((a,b)=>a.monthlyPrice-b.monthlyPrice)[0]||null;
  const fastest=offers.filter(o=>positive(o.downloadMbps)&&!o.speedEvidence).sort((a,b)=>b.downloadMbps-a.downloadMbps||(positive(a.monthlyPrice)?a.monthlyPrice:Infinity)-(positive(b.monthlyPrice)?b.monthlyPrice:Infinity))[0]||null;
  return {provider,entry,fastest};
 });
}
