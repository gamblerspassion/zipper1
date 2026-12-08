// Browser-safe view generated from the commercial dataset. Local service eligibility is resolved separately.
import data from '@data/providers.json';
export interface Plan {
  name:string; speed:number; uploadSpeed:number|null; price:number|null; promoPrice:number|null;
  pricePrefix?:string; priceScope?:string; contractTerms?:string; priceNote:string; contract:string|null; dataCap:string|null; type?:string; features:string[];
}
export interface Provider {
  id:string; slug:string; name:string; logo:string|null; types:string[]; rating:number|null; reviewCount:number|null;
  isPartner:boolean; description:string; pros:string[]; cons:string[]; coverage:string[]; plans:Plan[];
  topCities?:string[]; promo?:string; reviewSource?:string; reviewUrl?:string; callForPricing?:boolean;
  startingPrice?:number|null; startingPriceScope?:string; startingPriceNote?:string; contract?:string; contractTerms?:string; marketEvidence?:boolean; zipCount?:number; stateCounts?:{state:string;zipCount:number}[]; priceScope?:string;
}
export const providers:Provider[]=data.providers as Provider[];
const slugAliases:Record<string,string>={'att':'att-fiber','tmobile':'tmobile-fiber','t-mobile-fiber':'tmobile-fiber','verizon':'verizon-fios'};
export function getProviderById(id:string|null|undefined):Provider|undefined {return typeof id==='string'?providers.find(p=>p.id===id||p.slug===(slugAliases[id]||id)):undefined;}
export function getProviderBySlug(slug:string|null|undefined):Provider|undefined {return getProviderById(slug);}
export function getPartnerProviders():Provider[]{return [...providers];}
export function getAllProviders():Provider[]{return [...providers];}
export function getProvidersByType(type:string):Provider[]{return providers.filter(p=>p.types.includes(type));}
// State coverage means positive evidence somewhere in the state, not statewide eligibility.
export function getProvidersByState(state:string):Provider[]{return providers.filter(p=>p.coverage.includes(state.toUpperCase()));}
const positive=(v:number|null|undefined):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>0;
export function getMinPrice(provider:Provider):number|null{if(positive(provider.startingPrice))return provider.startingPrice;const guide=provider.plans.filter(o=>!o.priceScope||o.priceScope==='published-guide').map(o=>o.promoPrice).filter(positive);const values=guide.length?guide:provider.plans.map(o=>o.promoPrice).filter(positive);return values.length?Math.min(...values):null;}
export function getMaxSpeed(provider:Provider):number{return Math.max(0,...provider.plans.map(p=>p.speed));}
export function getMaxUpload(provider:Provider):number|null{const values=provider.plans.map(p=>p.uploadSpeed).filter(positive);return values.length?Math.max(...values):null;}
export function formatSpeed(speed:number|null|undefined):string{if(!positive(speed))return 'Explore speed tiers';return speed>=1000?(speed/1000).toString()+' Gbps':speed+' Mbps';}
export function getSpeedValue(speed:number|null|undefined):string{return positive(speed)?String(speed>=1000?speed/1000:speed):'Check';}
export function getSpeedUnit(speed:number|null|undefined):string{return positive(speed)?speed>=1000?'Gbps':'Mbps':'';}
export function formatPrice(price:number|null|undefined):string{return positive(price)?'$'+price.toFixed(2):'Explore plans';}
export const CALL_FOR_PRICING_LABEL='Explore available plans';
export function isCallForPricing(provider:Provider):boolean{return getMinPrice(provider)===null;}
export function getPriceLabel(provider:Provider):string{const price=getMinPrice(provider);return price===null?CALL_FOR_PRICING_LABEL:formatPrice(price)+'/mo';}
export function getTypeLabel(type:string):string{return ({fiber:'Fiber',cable:'Cable',dsl:'DSL','5g':'5G',satellite:'Satellite','fixed-wireless':'Fixed Wireless'} as Record<string,string>)[type]||type;}
export function getTypeColor(type:string):string{return ({fiber:'green',cable:'blue',dsl:'amber','5g':'cyan',satellite:'purple','fixed-wireless':'teal'} as Record<string,string>)[type]||'blue';}
export function renderStars(rating:number|null|undefined):string{if(!positive(rating)||rating>5)return 'Not rated';const full=Math.floor(rating),half=rating%1>=0.3;return '★'.repeat(full)+(half?'½':'')+'☆'.repeat(5-full-(half?1:0));}
export const stateNames:Record<string,string>={AL:'Alabama',AK:'Alaska',AZ:'Arizona',AR:'Arkansas',CA:'California',CO:'Colorado',CT:'Connecticut',DE:'Delaware',DC:'Washington DC',FL:'Florida',GA:'Georgia',HI:'Hawaii',ID:'Idaho',IL:'Illinois',IN:'Indiana',IA:'Iowa',KS:'Kansas',KY:'Kentucky',LA:'Louisiana',ME:'Maine',MD:'Maryland',MA:'Massachusetts',MI:'Michigan',MN:'Minnesota',MS:'Mississippi',MO:'Missouri',MT:'Montana',NE:'Nebraska',NV:'Nevada',NH:'New Hampshire',NJ:'New Jersey',NM:'New Mexico',NY:'New York',NC:'North Carolina',ND:'North Dakota',OH:'Ohio',OK:'Oklahoma',OR:'Oregon',PA:'Pennsylvania',RI:'Rhode Island',SC:'South Carolina',SD:'South Dakota',TN:'Tennessee',TX:'Texas',UT:'Utah',VT:'Vermont',VA:'Virginia',WA:'Washington',WV:'West Virginia',WI:'Wisconsin',WY:'Wyoming'};
export const stateProviders:Record<string,string[]>=data.stateProviders;
