/** Shared build-time page context. Only actual associated ZIP evidence. */
import {getTemplateMarket,listTemplatePaths,listStateTemplatePaths,listStateShoppingCityPaths,isTemplatePath} from './template-market.mjs';
import {getRouteRecord} from './geographic-routes.mjs';
import {postalNavigation,postalShoppingUrl} from './geographic-scope.mjs';
import {getZipMarket,getZipEvidence,getStateMarket,getCommercialProviders} from './commercial-market.mjs';
import {expansionStateDirectory} from './supplemental-local.mjs';
import {getSupplementalMarket} from './supplemental-market.mjs';
import {offerSummary,formatMarketPrice,formatMarketSpeed} from './market-view.mjs';
const statePaths=new Map(expansionStateDirectory().map(s=>[s.state,s.path]));for(const p of listTemplatePaths('state'))statePaths.set(getRouteRecord(p).state,p);
const byParent=new Map(),areaZips=new Map();for(const p of listTemplatePaths('neighborhood')){const parent=getRouteRecord(p).parent;if(parent){const v=byParent.get(parent)||[];v.push(p);byParent.set(parent,v);}areaZips.set(p,getTemplateMarket(p)?.zipCodes||[]);}
const stateNames={AL:'Alabama',AK:'Alaska',AZ:'Arizona',AR:'Arkansas',CA:'California',CO:'Colorado',CT:'Connecticut',DE:'Delaware',DC:'Washington, DC',FL:'Florida',GA:'Georgia',HI:'Hawaii',ID:'Idaho',IL:'Illinois',IN:'Indiana',IA:'Iowa',KS:'Kansas',KY:'Kentucky',LA:'Louisiana',ME:'Maine',MD:'Maryland',MA:'Massachusetts',MI:'Michigan',MN:'Minnesota',MS:'Mississippi',MO:'Missouri',MT:'Montana',NE:'Nebraska',NV:'Nevada',NH:'New Hampshire',NJ:'New Jersey',NM:'New Mexico',NY:'New York',NC:'North Carolina',ND:'North Dakota',OH:'Ohio',OK:'Oklahoma',OR:'Oregon',PA:'Pennsylvania',RI:'Rhode Island',SC:'South Carolina',SD:'South Dakota',TN:'Tennessee',TX:'Texas',UT:'Utah',VT:'Vermont',VA:'Virginia',WA:'Washington',WV:'West Virginia',WI:'Wisconsin',WY:'Wyoming'};
const link=p=>{const r=getRouteRecord(p);return {path:p,name:r.name||stateNames[r.state]||r.market,state:r.state,family:r.family};};
const brandNames=new Map(getCommercialProviders().map(p=>[p.slug,p.name]));
export function zipLink(zip){return postalShoppingUrl(zip);}
export function stateDirectory(){return [...statePaths].map(([state,path])=>({state,path,name:stateNames[state]||state})).sort((a,b)=>a.name.localeCompare(b.name));}
export function marketContext(path){
 const m=getTemplateMarket(path);if(!m)return null;const r=getRouteRecord(path);const stateName=stateNames[m.state]||m.state;
 const name=m.family==='state'||m.family==='provider-state'?stateName:m.name;const label=m.family==='zip'?`${name}, ${stateName} (ZIP ${r.market})`:m.family==='state'||m.family==='provider-state'?stateName:`${name}, ${stateName}`;
 const supplemental=m.family==='zip'?getSupplementalMarket(m.zipCodes):[];
 const supplementalEntry=supplemental.length?[...supplemental].sort((a,b)=>a.startingPrice-b.startingPrice)[0]:null;
 const summary=offerSummary(m.providers);const zips=m.zipCodes;const zipRows=zips.map(zip=>({zip,path:zipLink(zip),lookup:postalNavigation(zip,{includeRelated:false})?.lookup,providers:getZipEvidence(zip).filter(p=>!r.provider||p.slug===r.provider).map(p=>({slug:p.slug,name:brandNames.get(p.slug),fiber:p.technologies.includes('fiber'),cable:p.technologies.includes('cable')}))}));
 const positive=zipRows.filter(z=>z.providers.length).length,fiberCount=zipRows.filter(z=>z.providers.some(p=>p.fiber)).length,cableCount=zipRows.filter(z=>z.providers.some(p=>p.cable)).length,multiple=zipRows.filter(z=>z.providers.length>1).length;
 const cityParent=m.parent?.family==='city'?m.parent:null;
 const parentRecord=cityParent?getRouteRecord(cityParent.path):null;
 const siblingPaths=cityParent?(byParent.get(cityParent.path)||[]):[];
 const nearby=siblingPaths.filter(p=>p!==path).map(p=>{return {...link(p),sharedZips:(areaZips.get(p)||[]).filter(z=>zips.includes(z))};}).filter(n=>n.sharedZips.length).sort((a,b)=>b.sharedZips.length-a.sharedZips.length||a.name.localeCompare(b.name)).slice(0,16);
 const cityLinks=m.family==='state'?listStateShoppingCityPaths(m.state).map(link):m.family==='provider-state'?listStateTemplatePaths(m.state,'provider-city').filter(p=>getRouteRecord(p).provider===r.provider).map(link):[];
 const independentZipLinks=m.family==='state'?listStateTemplatePaths(m.state,'zip').map(p=>({path:p,zip:getRouteRecord(p).market,name:getRouteRecord(p).name})):[];
 const parentZips=cityParent?getTemplateMarket(cityParent.path)?.zipCodes||[]:[];
 const zipNeighbors=parentZips.filter(z=>z!==r.market).map(zip=>({zip,path:zipLink(zip)})).slice(0,18);
 const providerLinks=m.children.filter(c=>c.family==='provider-city'||c.family==='provider-state');
 const neighborhoods=m.family==='zip'?siblingPaths.filter(p=>areaZips.get(p)?.includes(r.market)).map(link).slice(0,24):m.children.filter(c=>c.family==='neighborhood').map(c=>({path:c.path,name:c.label}));
 const statePath=statePaths.get(m.state)||'/internet-providers';
 const fiber=m.providers.filter(p=>p.technologies.includes('fiber')),cable=m.providers.filter(p=>p.technologies.includes('cable'));
 const scope=m.family==='provider-state'?'This provider reports service in parts of the state, not every city or home.':m.family==='provider-city'?'This provider reports service in ZIP areas associated with this city.':m.family==='neighborhood'?'These providers report service in ZIP areas associated with this neighborhood; this is not a neighborhood coverage percentage.':m.family==='state'?'These providers report service in parts of the state, not every city or home.':m.family==='zip'?'These providers report service somewhere in this ZIP code.':'These providers report service in ZIP areas associated with this city.';
 const tech=[fiber.length?`${fiber.map(p=>p.name).join(', ')} report fiber service`:null,cable.length?`${cable.map(p=>p.name).join(', ')} report cable service`:null].filter(Boolean).join('. ');
 const intro=!m.providers.length&&supplemental.length?`${supplemental.map(p=>p.name).join(', ')} report fixed wireless or satellite service in this ZIP area. Compare the plans shown and confirm your address.`:tech?`${tech}. ${scope} Check service at your exact address.`:`${scope} Our team can help you explore service options for your home.`;
 const faqs=[
 {question:`Which internet providers can I compare in ${label}?`,answer:m.providers.length||supplemental.length?`${[...m.providers,...supplemental].map(p=>p.name).join(', ')}. ${scope} Other providers may serve your home. Confirm service at your address.`:intro},
 {question:`Is fiber internet available in ${label}?`,answer:fiber.length?`${fiber.map(p=>p.name).join(', ')} report fiber service in the ${m.family==='zip'?'ZIP':'associated ZIP'} areas. Choose a plan to check service for your address.`:'Explore the available connection options for your home with our team.'},
 {question:`What is the lowest listed internet price in ${label}?`,answer:!m.providers.length&&supplementalEntry?`${supplementalEntry.name} lists plans from ${formatMarketPrice(supplementalEntry.startingPrice)} where eligible. ${supplementalEntry.startingPriceNote}`:summary.cheapest?`${summary.cheapest.name} lists a promotional tier at ${formatMarketPrice(summary.lowest)} where eligible. ${summary.cheapest.plans.find(o=>o.promoPrice===summary.lowest)?.priceNote||''} Confirm all charges for your service address.`:'Get help finding the right internet plan for your home.'},
 {question:`Which speed should I choose in ${label}?`,answer:`Start with simultaneous activities. Browsing and a few streams can often work on 100–300 Mbps; large downloads, multiple video calls and several 4K streams may benefit from more. ${summary.fastest?`${summary.fastest.name} lists a tier of ${formatMarketSpeed(summary.highest)} among the plans shown; verify eligibility and upload speed.`:''}`},
 {question:`How do I check service at my home in ${label}?`,answer:m.family==='neighborhood'?`Start with your actual service ZIP. Associated ZIP areas: ${zips.slice(0,12).join(', ')}. Compare the ZIP results, then confirm your street address.`:m.family==='state'?`Use your service ZIP or choose a city guide below; statewide listings are not an address-level check.`:'Use the ZIP lookup to narrow the options, then request service-address qualification and installation timing.'},
 {question:`How can I switch internet providers in ${label}?`,answer:'Confirm the new provider can serve your address, compare the total cost and installation date, test the new connection before canceling the old one, and return any rented equipment.'},
 {question:`What should I ask before accepting an internet promotion in ${label}?`,answer:'Ask when the price changes, which payment method or bundle is required, whether equipment and installation are included, and whether cancellation fees or data limits apply.'},
 ];
 return {m,r,name,label,supplemental,supplementalEntry,stateName,statePath,summary,zips,zipRows,positive,fiberCount,cableCount,multiple,cityParent,parentRecord,nearby,cityLinks,independentZipLinks,zipNeighbors,providerLinks,neighborhoods,fiber,cable,scope,intro,faqs,states:stateDirectory()};
}
