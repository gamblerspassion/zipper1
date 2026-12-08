/** Residential supplemental products. The network report is not a retail address qualification.
 * Wired ranks and wired metrics must remain independent. Starlink never enters our intake. */
import {providerHandoffUrl} from './provider-handoff.mjs';
const checkedDate='2026-12-02';
const speedEvidenceByPlan={
 'AT&T Internet Air':{kind:'typical-range',minMbps:90,maxMbps:300,uploadMinMbps:8,uploadMaxMbps:30,sourceUrl:'https://www.att.com/internet/internet-service-plans/',checkedDate},
 'Rely Internet':{kind:'typical-range',minMbps:133,maxMbps:354,sourceUrl:'https://www.t-mobile.com/home-internet/plans',checkedDate},
 'Amplified Internet':{kind:'typical-range',minMbps:170,maxMbps:498,sourceUrl:'https://www.t-mobile.com/home-internet/plans',checkedDate},
 'All-In Internet':{kind:'typical-range',minMbps:170,maxMbps:498,sourceUrl:'https://www.t-mobile.com/home-internet/plans',checkedDate},
 'Residential Max':{kind:'typical-up-to',maxMbps:400,sourceUrl:'https://starlink.com/us/support/article/886607c4-df3e-cdbd-4b3b-f998eda7ad98',checkedDate}
};
const definitions=[
 {bit:1,slug:'att-air',name:'AT&T Internet Air',logo:'/att-air-logo.webp',technologies:['5g'],contract:'No annual contract',terms:'With AutoPay and paperless billing, plus taxes and fees. Check your address.',sourceUrl:'https://www.att.com/internet/internet-air/',priceDate:'2026-11-30',plans:[['AT&T Internet Air',null,55,['Unlimited data','Included All-Fi Hub','Self-setup']]]},
 {bit:2,slug:'starlink',name:'Starlink',logo:'/starlink-logo.webp',technologies:['satellite'],contract:'Residential satellite internet',terms:'Residential plan rates; equipment and final offer terms at checkout.',sourceUrl:'https://starlink.com/us/service-plans',priceDate:'2026-11-23',plans:[['Residential 100 Mbps',100,55,[]],['Residential 200 Mbps',200,85,[]],['Residential Max',null,130,[]]]},
 {bit:8,slug:'tmobile-5g',name:'T-Mobile Home Internet',logo:'/tmobile-5g-logo.webp',technologies:['5g'],contract:'No annual contract',terms:'With AutoPay, plus taxes and fees. Eligible voice-line savings may apply.',sourceUrl:'https://www.t-mobile.com/home-internet/plans',priceDate:'2026-11-30',plans:[['Rely Internet',null,50,['Gateway included','Unlimited data']],['Amplified Internet',null,60,['Premium gateway','Unlimited data']],['All-In Internet',null,70,['Premium gateway','Additional benefits; check offer terms']]]}
];
export const ACTIVE_SUPPLEMENTAL_MASK=11;
export const SUPPLEMENTAL_PRICE_DATE='2026-11-30';
export function supplementalOffers(mask=ACTIVE_SUPPLEMENTAL_MASK){return definitions.filter(p=>mask&p.bit).map(p=>{
 const offers=p.plans.map(([name,downloadMbps,monthlyPrice,features])=>({name,downloadMbps,monthlyPrice,priceNote:p.terms,priceScope:'select-market',technology:p.technologies[0],contract:p.contract,uploadMbps:null,regularPrice:null,dataCap:null,features,...(speedEvidenceByPlan[name]?{speedEvidence:speedEvidenceByPlan[name]}:{})}));
 return {slug:p.slug,name:p.name,logo:p.logo,technologies:[...p.technologies],contract:p.contract,startingPrice:Math.min(...offers.map(o=>o.monthlyPrice)),startingPriceNote:p.terms,startingPriceScope:'select-market',availabilityNote:'Check service at your exact address.',addressQualification:true,sourceUrl:p.sourceUrl,priceDate:p.priceDate,offers,checkout:providerHandoffUrl(p.slug)?{type:'tracked_provider_handoff',href:providerHandoffUrl(p.slug)}:{provider:p.slug,plan:null}};
});}
export function supplementalProvider(slug){return supplementalOffers().find(p=>p.slug===slug)??null;}
export function supplementalLookupOptions(mask){return supplementalOffers(mask).map(p=>({...p,technologies:p.technologies.map(t=>t==='5g'?'5G home internet':'Satellite'),price:p.startingPrice,terms:p.startingPriceNote,priceScope:p.startingPriceScope}));}
