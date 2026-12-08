/** Published typical ranges are not fixed advertised tiers or address qualification. */
export function formatDownloadMbps(n){return typeof n==='number'&&Number.isFinite(n)&&n>0?(n>=1000?`${n/1000} Gbps`:`${n} Mbps`):null;}
export function offerDownloadLabel(o){const e=o?.speedEvidence;if(e?.kind==='typical-range')return `${e.minMbps}–${e.maxMbps} Mbps`;if(e?.kind==='typical-up-to')return `Up to ${e.maxMbps}+ Mbps`;return formatDownloadMbps(o?.downloadMbps??o?.speed)||'See listed tiers';}
export function offerDownloadBasis(o){return o?.speedEvidence?'Typical download':'Download';}
export function pricedOffer(p){return p?.offers?.find(o=>o.monthlyPrice===(p.startingPrice??p.price))??p?.offers?.[0]??null;}
export function providerTypicalDownload(p){const o=pricedOffer(p);return `${offerDownloadLabel(o)}${o?.speedEvidence?' typical':''}`;}
export function offerUploadLabel(o){const e=o?.speedEvidence;if(e?.uploadMinMbps&&e?.uploadMaxMbps)return `${e.uploadMinMbps}–${e.uploadMaxMbps} Mbps`;return formatDownloadMbps(o?.uploadMbps??o?.uploadSpeed);}
