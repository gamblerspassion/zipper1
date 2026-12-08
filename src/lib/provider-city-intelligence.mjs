/** Provider-city-only buying insights; dated FCC reporting is not retail eligibility. */
import {providerLocalReports,providerCoverageContrasts} from './fin-editorial.mjs';
import {getCommercialProviders} from './commercial-market.mjs';
import {supplementalOffers} from './supplemental-catalog.mjs';
import {offerDownloadLabel,offerUploadLabel} from './offer-speed.mjs';
import {zipResearchProfile} from './fin-research.mjs';
import {listTemplatePaths} from './template-market.mjs';
import {listSupplementalExpansionPaths,getSupplementalExpansionFamily} from './supplemental-local.mjs';
const brands=[...getCommercialProviders(),...supplementalOffers()];
let providerCityPaths;
const routes=()=>providerCityPaths??=new Set([...listTemplatePaths('provider-city'),...listSupplementalExpansionPaths().filter(p=>getSupplementalExpansionFamily(p)==='provider-city')]);
const positive=(zips,slug)=>providerLocalReports(zips,slug).filter(r=>r.locations>0&&r.percent>0);
export function providerCityIntelligence({path,provider,zips}){
 const scope=[...new Set(zips)].sort(), rows=positive(scope,provider.slug);
 const covered=[...new Set(rows.map(r=>r.zip))].sort();
 const strongest=[...rows].sort((a,b)=>b.percent-a.percent||a.zip.localeCompare(b.zip)||a.name.localeCompare(b.name))[0]??null;
 const byTechnology=[...new Set(rows.map(r=>r.technology))];
 const market=path.split('/').filter(Boolean).at(-1);
 const alternatives=brands.filter(b=>b.slug!==provider.slug).flatMap(b=>{
  const reports=positive(scope,b.slug);if(!reports.length)return [];
  const localZips=[...new Set(reports.map(r=>r.zip))];
  const candidate='/provider/'+b.slug+'/'+market;
  return [{slug:b.slug,name:b.name,zips:localZips.length,shared:localZips.filter(z=>covered.includes(z)).length,technologies:[...new Set(reports.map(r=>r.technology))],path:routes().has(candidate)?candidate+'/':null}];
 }).sort((a,b)=>b.shared-a.shared||b.zips-a.zips||a.name.localeCompare(b.name));
 const priced=provider.offers.filter(o=>Number.isFinite(o.monthlyPrice)&&o.monthlyPrice>0);
 const cheapest=[...priced].sort((a,b)=>a.monthlyPrice-b.monthlyPrice)[0]??null;
 const fixed=provider.offers.filter(o=>!o.speedEvidence&&Number.isFinite(o.downloadMbps)&&o.downloadMbps>0);
 const fastest=[...fixed].sort((a,b)=>b.downloadMbps-a.downloadMbps)[0]??null;
 const uploads=fixed.filter(o=>Number.isFinite(o.uploadMbps)&&o.uploadMbps>0).sort((a,b)=>b.uploadMbps-a.uploadMbps);
 const upload=uploads[0]??null;
 // Compare only plans with comparable fixed wired tiers. Typical wireless ranges and
 // satellite service levels are not interchangeable with fixed wired speed tiers.
 const valueCandidates=fixed.filter(o=>['fiber','cable'].includes(o.technology)&&Number.isFinite(o.monthlyPrice)&&o.monthlyPrice>0);
 const value=valueCandidates.length>1&&new Set(valueCandidates.map(o=>o.technology+'|'+o.priceScope+'|'+o.priceNote)).size===1?[...valueCandidates].sort((a,b)=>a.monthlyPrice/a.downloadMbps-b.monthlyPrice/b.downloadMbps||a.monthlyPrice-b.monthlyPrice)[0]:null;
 const entry=cheapest&&fixed.includes(cheapest)?cheapest:null;
 const upgrade=entry&&['fiber','cable'].includes(entry.technology)?[...valueCandidates].filter(o=>o.technology===entry.technology&&o.priceScope===entry.priceScope&&o.priceNote===entry.priceNote&&o.downloadMbps>entry.downloadMbps&&o.monthlyPrice>entry.monthlyPrice).sort((a,b)=>a.monthlyPrice-b.monthlyPrice||a.downloadMbps-b.downloadMbps)[0]??null:null;
 const upgradeCost=upgrade?Number((upgrade.monthlyPrice-entry.monthlyPrice).toFixed(2)):null;
 const contrast=providerCoverageContrasts(scope,provider.slug)?.groups.filter(g=>g.low.network[2]>0&&g.high.network[2]>0)??[];
 // Local technology context: these are the strongest reported technology-level
 // examples, not measurements or attribution to the selected retail provider.
 const localProfiles=covered.map(zip=>({zip,profile:zipResearchProfile(zip)}));
 const wiredContext=localProfiles.filter(x=>x.profile?.network?.fiber||x.profile?.network?.cable);
 const noWiredEvidence=localProfiles.filter(x=>x.profile&&!x.profile.network?.fiber&&!x.profile.network?.cable).length;
 const speedExample=localProfiles.find(x=>x.zip===strongest?.zip&&x.profile?.speed)??localProfiles.find(x=>x.profile?.speed);
 const speedRows=speedExample?Object.entries(speedExample.profile.speed).filter(([t,n])=>['fiber','cable','fixed_wireless','satellite'].includes(t)&&Array.isArray(n)&&n[1]>0).map(([technology,n])=>({technology,name:n[0],download:n[1],upload:n[2]})):[];
 const tech=provider.technologies.includes('fiber')?{title:'Choosing fiber speed',text:'Compare advertised download and upload tiers for simultaneous streaming, video calls and large transfers. Check the actual connection technology and upload rate at your address.'}:provider.slug==='starlink'?{title:'Choosing satellite service',text:'Check installation space, equipment and the view of the sky. Compare terrestrial alternatives where reported, and confirm current satellite capacity and plan terms directly.'}:provider.technologies.includes('5g')?{title:'Choosing fixed wireless service',text:'Typical speeds are ranges, not fixed speed tiers. Gateway placement, signal and network capacity affect performance; confirm eligibility and compare wired alternatives if available.'}:{title:'Choosing cable speed',text:'Compare the download tier, upload rate, data policies and equipment costs. A larger download tier does not necessarily improve upload performance or latency.'};
 return {scope,covered,rows,strongest,byTechnology,alternatives,cheapest,fastest,upload,tech,value,entry,upgrade,upgradeCost,contrast,wiredContextCount:wiredContext.length,noWiredEvidence,profileCount:localProfiles.filter(x=>x.profile).length,speedZip:speedExample?.zip??null,speedRows};
}

/** The exact same localized FAQ model is rendered visibly and passed to FAQ schema. */
export function providerCityFaqs(provider,zips,location){
 const scope=[...new Set(zips)].sort(),covered=[...new Set(positive(scope,provider.slug).map(r=>r.zip))].sort();
 const cheapest=[...provider.offers].filter(o=>Number.isFinite(o.monthlyPrice)&&o.monthlyPrice>0).sort((a,b)=>a.monthlyPrice-b.monthlyPrice)[0];
 const sample=covered.slice(0,4).join(', '), brand=provider.name;
 return [
  {question:`Is ${brand} available in ${location}?`,answer:`December 2025 FCC reporting matches ${brand}'s network identities in ${covered.length} of ${scope.length} associated ZIP areas${sample?`, including ${sample}`:''}. Reported network presence is not an address-level service guarantee.`},
  {question:`How much does ${brand} internet cost in ${location}?`,answer:cheapest?`The lowest listed monthly rate is $${cheapest.monthlyPrice.toFixed(2)} for ${cheapest.name}, where eligible. ${cheapest.priceNote||'Confirm the offer and total charges for your address.'}`:'Request a price for the available plan at your service address.'},
  {question:`Which ${brand} plan should I choose in ${location}?`,answer:provider.slug==='starlink'?'Compare residential plan options, equipment costs and installation requirements. Check the current plan and capacity directly with Starlink.':provider.technologies.includes('5g')?'Compare monthly cost, typical speed ranges and included gateway features. Test performance at your home, especially during busy hours.':'Compare the listed download and upload tiers with the number of simultaneous users, video calls and large transfers in your home. Confirm the actual technology and upload speed before selecting a tier.'},
  {question:`How do I order ${brand} in ${location}?`,answer:provider.slug==='starlink'?'Choose a plan above to continue directly to Starlink and check equipment, availability and final terms.':'Select Order Now on your preferred plan and provide your service address through Home Internet Match to confirm eligibility, charges and installation timing.'},
  {question:`What should I check before switching to ${brand} in ${location}?`,answer:'Confirm the promotional and regular rates, payment conditions, equipment and installation charges, and any cancellation terms. Keep your existing service until the new connection is working, if possible.'}
 ];
}
