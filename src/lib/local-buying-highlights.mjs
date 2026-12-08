// Consumer-facing local buying highlights use whole offer records, never splice price and speed.
// These are advertised offers, not household availability or exhaustive market rankings.
export function localBuyingHighlights(providers){
 const by=new Map();for(const p of providers){if(!p?.slug||!Array.isArray(p.offers))continue;for(const o of p.offers){if(!Number.isFinite(o.monthlyPrice)||o.monthlyPrice<=0)continue;const key=[p.slug,o.name,o.technology,o.monthlyPrice,o.downloadMbps,o.priceScope].join('|');if(!by.has(key))by.set(key,{slug:p.slug,provider:p.name,offer:o});}}
 const offers=[...by.values()].sort((a,b)=>a.offer.monthlyPrice-b.offer.monthlyPrice||(b.offer.downloadMbps||0)-(a.offer.downloadMbps||0)||a.slug.localeCompare(b.slug)||String(a.offer.name).localeCompare(String(b.offer.name)));
 const pick=pred=>offers.find(r=>pred(r.offer))||null;
 const under=offers.filter(r=>r.offer.monthlyPrice<50),underProviders=[...new Set(under.map(r=>r.slug))];
 const fiber=providers.filter(p=>p.technologies?.includes('fiber')).map(p=>({slug:p.slug,name:p.name}));
 return {entry:offers[0]||null,gigabit:pick(o=>o.downloadMbps===1000&&!o.speedEvidence),fiberEntry:pick(o=>o.technology==='fiber'),under50:{plans:under.length,providers:underProviders.length,entry:under[0]||null},fiber:[...new Map(fiber.map(r=>[r.slug,r])).values()]};
}
export function offerScope(o){return o.priceScope==='select-market'?'Select-market offer':o.priceScope==='regional-example'?'Published regional offer':'Published offer';}
export function offerSpeed(o){if(o.speedEvidence?.kind==='typical-range')return 'Typical '+o.speedEvidence.minMbps+'–'+o.speedEvidence.maxMbps+' Mbps';if(o.speedEvidence?.kind==='typical-up-to')return 'Typical up to '+o.speedEvidence.maxMbps+' Mbps';return o.downloadMbps>0?(o.downloadMbps>=1000?o.downloadMbps/1000+' Gig':o.downloadMbps+' Mbps'):'Check speed at your address';}
