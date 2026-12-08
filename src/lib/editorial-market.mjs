/** Build-time editorial pricing view — the same published plans as the shopping pages. */
import {nationalProvider,nationalProviders,comparison,comparisonDirectory} from './national-market.mjs';
import {toOriginalProvider,formatMarketSpeed,formatMarketPrice,advertisedPrice} from './market-view.mjs';
export const guideProvider=nationalProvider;
export const guideProviders=nationalProviders;
export const guideComparison=comparison;
export function editorialView(m){return {...toOriginalProvider(m),coverage:m.stateCounts.map(s=>s.state),zipCount:m.zipCount,stateCounts:m.stateCounts};}
export const getMinPrice=advertisedPrice;
export const getMaxSpeed=p=>Math.max(0,...p.plans.map(o=>o.speed));
export const getMaxUpload=p=>{const a=p.plans.map(o=>o.uploadSpeed).filter(v=>typeof v==='number'&&v>0);return a.length?Math.max(...a):null;};
export const formatSpeed=formatMarketSpeed;
export const formatPrice=v=>typeof v==='number'&&Number.isFinite(v)&&v>0?'$'+v.toFixed(2):'Explore plans';
export const priceLabel=formatMarketPrice;
export {comparisonDirectory};
