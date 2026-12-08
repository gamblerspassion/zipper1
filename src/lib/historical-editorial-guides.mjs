/** Narrow, explicit preservation of clicked historical supporting pages. Not an expansion of the sales network. */
import {getNationalAdvertisedMarket,getZipEvidence,listZipCodes,getStateMarket} from './commercial-market.mjs';
import {supplementalProvider} from './supplemental-catalog.mjs';
import {getLegacyDisposition} from './geographic-routes.mjs';
const guides=new Map(getNationalAdvertisedMarket().map(p=>[p.slug,p]));
const reviewed='2026-11-30';
// Official source descriptions reviewed on the date above. No outside-provider pricing or order actions.
const education={
 'altafiber':{name:'altafiber',type:'Fiber',description:'Fioptics is altafiber’s fiber-to-the-home service. Compare the exact tier, upload speed, equipment cost and the rate after the offer period.',source:'https://www.altafiber.com/internet',questions:'Ask whether the address is connected to fiber and whether Wi-Fi equipment is included.'},
 'att-air':{name:'AT&T Internet Air',type:'Fixed wireless',description:'Internet Air uses the AT&T cellular network and a home gateway, rather than the wired AT&T Fiber connection. Wireless performance depends on the signal and network conditions at your address.',source:'https://www.att.com/internet/internet-air/',questions:'Check gateway placement, typical speeds at your address and whether the available service is Internet Air or Fiber.'},
 'earthlink':{name:'EarthLink',type:'Fiber, fixed wireless or satellite',description:'EarthLink advertises different residential connection types. Its fiber offer is not the same product as its wireless or satellite offer. Confirm which network and technology would serve the address.',source:'https://www.earthlink.net/internet/',questions:'Ask about installation, the underlying connection, recurring charges and the complete contract for the specific offer.'},
 'verizon':{name:'Verizon Home Internet',type:'Fios fiber or cellular home internet',description:'Verizon markets both wired Fios and cellular home internet. They are different services with different coverage and plan terms. Our partner shopping listings are limited to Fios.',source:'https://www.verizon.com/home/internet/',questions:'First confirm whether the address qualifies for Fios, 5G Home Internet or another Verizon service.',partnerSlug:'verizon-fios'},
 'fidium':{name:'Fidium',type:'Fiber',description:'Fidium offers residential fiber plans, including tiers with equal advertised download and upload rates. Confirm local tiers and the ongoing bill after promotional terms.',source:'https://www.fidiumfiber.com/',questions:'Compare the regular rate, equipment and installation with the broadband facts label.'},
 'consolidated-communications':{name:'Consolidated Communications',type:'Existing service / Fidium brand transition',description:'Consolidated Communications announced in September 2025 that it was bringing its residential, business and wholesale operations together under the Fidium name. Existing customers should check their actual account and service before assuming a new fiber offer is available.',source:'https://www.fidiumfiber.com/Future',questions:'Confirm your current service technology and account terms directly with the provider.'},
 'geolinks':{name:'GeoLinks',type:'Fixed wireless',description:'GeoLinks describes service delivered from a tower to a fixed receiving antenna. Availability can depend on installation feasibility and the network serving the address.',source:'https://www.geolinks.com/products/internet',questions:'Ask about line of sight, actual performance, installation and equipment.'},
 'lumen':{name:'Lumen',type:'Business networks and legacy consumer service',description:'Lumen completed the sale of its consumer fiber-to-the-home business in eleven states to AT&T in 2026. A former Lumen or CenturyLink customer should confirm which company now provides and supports the existing service.',source:'https://ir.lumen.com/news/news-details/2026/Lumen-Completes-Sale-of-Consumer-Fiber-to-the-Home-Business-to-ATT/default.aspx',questions:'Use the provider named on your current bill for support; do not assume a historical brand identifies a new residential offer.'},
 'mediacom':{name:'Mediacom',type:'Wired and fixed wireless products',description:'Mediacom distinguishes Xtream wired internet from Bolt fixed wireless in its residential service agreement. Verify the actual technology and plan at the address.',source:'https://www.mediacomcable.com/legal/residential-customer-and-user-agreement/',questions:'Compare the broadband facts label for typical speeds, upload rates, data allowances and fees.'},
 'sparklight':{name:'Sparklight',type:'Internet including fiber in eligible areas',description:'Sparklight markets home internet and a separate fiber offering. The exact connection type and available tier depend on your address.',source:'https://www.sparklight.com/fiber',questions:'Confirm whether the offered tier is cable or fiber and compare upload speed and data terms.'},
 'starlink':{name:'Starlink',type:'Satellite',description:'Starlink residential internet connects using satellite equipment. Performance can be affected by the installation location, obstructions and network demand.',source:'https://starlink.com/home',questions:'Check sky visibility, equipment requirements and the conditions of the residential service.'},
 'tmobile-5g':{name:'T-Mobile 5G Home Internet',type:'Fixed wireless',description:'T-Mobile Home Internet uses a gateway on its cellular network. It is separate from T-Mobile Fiber, and the two products have different eligibility and performance characteristics.',source:'https://www.t-mobile.com/home-internet/plans',questions:'Verify 5G signal and typical speeds at home; do not use a fiber price as a quote for wireless service.'},
};
const comparisonSlugs=['altafiber-vs-att-air','altafiber-vs-att-fiber','altafiber-vs-brightspeed','altafiber-vs-spectrum','altafiber-vs-tmobile-fiber','altafiber-vs-verizon','att-air-vs-brightspeed','att-air-vs-earthlink','att-air-vs-frontier','att-air-vs-kinetic','att-air-vs-spectrum','att-air-vs-tmobile-fiber','att-air-vs-verizon','att-fiber-vs-earthlink','att-fiber-vs-kinetic','brightspeed-vs-earthlink','brightspeed-vs-kinetic','brightspeed-vs-verizon','earthlink-vs-kinetic','earthlink-vs-spectrum','earthlink-vs-tmobile-fiber','earthlink-vs-verizon','frontier-vs-kinetic','frontier-vs-verizon','kinetic-vs-spectrum','kinetic-vs-verizon','tmobile-fiber-vs-verizon'];
const providers=['altafiber','att-air','consolidated-communications','fidium','geolinks','lumen','mediacom','verizon','starlink'];
const speedTests=['altafiber','fidium','mediacom','sparklight','starlink','tmobile-5g'];
const records=new Map();
for(const s of comparisonSlugs)records.set('/compare/'+s,{family:'historical-comparison',slugs:s.split('-vs-'),index:true});
for(const s of providers)records.set('/provider/'+s,{family:'historical-provider',slugs:[s],index:true});
for(const s of speedTests)records.set('/speed-test/'+s,{family:'historical-speed-test',slugs:[s],index:false});
for(const [slug,state,name] of [['alaska','AK','Alaska'],['rhode-island','RI','Rhode Island']])records.set('/internet-providers/'+slug,{family:'historical-state',state,name,index:false});
// GSC also observes old broad Verizon paths with no click row in some periods. Keep the actual product distinction.
for(const s of ['deals','speed-test'])records.set('/'+s+'/verizon',{family:s==='deals'?'historical-provider':'historical-speed-test',slugs:['verizon'],index:false});
const providersByZip=new Map();
for(const z of listZipCodes())for(const v of getZipEvidence(z)){if(!providersByZip.has(v.slug))providersByZip.set(v.slug,new Set());providersByZip.get(v.slug).add(z);}
function info(slug){
 const e=education[slug];const p=guides.get(e?.partnerSlug||slug);
 if(e)return {...e,partner:p||null,supplemental:supplementalProvider(slug),reviewed};
 if(!p)throw Error('Unrecognized historical provider '+slug);
 return {name:p.name,type:p.technologies.map(t=>t==='fiber'?'Fiber':'Cable').join(' / '),description:'Compare the listed wired plans and the actual connection type offered at your address. Published prices are not address quotes.',questions:p.contractTerms,partner:p,reviewed};
}
export function listHistoricalEditorialPaths(){return [...records].map(([path,v])=>({path,family:v.family,index:v.index}));}
export function historicalEditorialGuide(path){const r=records.get(path);if(!r)return null;
 if(r.state){const m=getStateMarket(r.state);return {...r,path,positiveZips:m.zips.filter(z=>getZipEvidence(z).length),postalCount:m.zips.length};}
 const options=r.slugs.map(info);const [a,b]=options;let common=null;
 if(b&&a.partner&&b.partner){const ap=providersByZip.get(a.partner.slug),bp=providersByZip.get(b.partner.slug);common=[...ap].filter(z=>bp.has(z)).length;}
 const title=r.family==='historical-comparison'?a.name+' vs '+b.name:r.family==='historical-speed-test'?a.name+' speed test':a.name+' internet guide';
 return {...r,path,title,options,common,reviewed};
}
