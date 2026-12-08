/** Guide offer lists reuse approved national catalog and order; never create offers or bundle quotes. */
import {nationalProviders} from './national-market.mjs';import {supplementalOffers} from './supplemental-catalog.mjs';
const catalog=()=>[...nationalProviders(),...supplementalOffers()];
const types={fiber:'fiber',cable:'cable',satellite:'satellite','5g':'5g','fixed-wireless':'5g',dsl:'dsl'};
const exclusions={'spectrum-alternatives':['spectrum'],'xfinity-alternatives':['xfinity'],'comcast-alternatives':['xfinity'],'att-alternatives':['att-fiber','att-air'],'cox-alternatives':[],'frontier-alternatives':['frontier']};
const consumer=['seniors','low-income','rural','gaming','streaming','apartments','students','work-from-home','large-households','smart-home','switch'];
// A mixed-technology brand's unspecified plans cannot establish a technology-specific rate.
function technologyOption(p,type){
 const offers=p.offers.filter(o=>o.technology===type||(o.technology==null&&p.technologies.length===1&&p.technologies[0]===type));
 const priced=offers.filter(o=>Number.isFinite(o.monthlyPrice)&&o.monthlyPrice>0);
 const standard=priced.filter(o=>o.priceScope==='published-guide');
 const rate=[...(standard.length?standard:priced)].sort((a,b)=>a.monthlyPrice-b.monthlyPrice)[0];
 return {...p,technologies:[type],offers,startingPrice:rate?.monthlyPrice??null,startingPriceScope:rate?.priceScope??null,startingPriceNote:rate?.priceNote??'No technology-specific rate is listed; confirm the connection and plan at your address.'};
}
export function guideCommercialOptions(slug){const rows=catalog();if(Object.hasOwn(types,slug))return {kind:'technology',options:rows.filter(p=>p.technologies.includes(types[slug])).map(p=>technologyOption(p,types[slug])),map:slug==='fiber'||slug==='cable'};if(Object.hasOwn(exclusions,slug))return {kind:'alternatives',options:rows.filter(p=>!exclusions[slug].includes(p.slug)),map:false};if(consumer.includes(slug))return {kind:'residential',options:rows,map:false};return {kind:'specialist',options:[],map:false};}
