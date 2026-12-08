/** Read-only national source audit. Does not build, deploy or send any order.
 * Execute from the pinned site's root, not the audit repo. */
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const mod=p=>import(pathToFileURL(resolve(p)).href);
const {getNationalAdvertisedMarket,getZipMarket,getStateMarket,getCityMarket,listZipCodes,listCityRoutes,getPostalIdentity,getZipEvidence}=await mod('src/lib/commercial-market.mjs');
const {supplementalOffers}=await mod('src/lib/supplemental-catalog.mjs');
const {getSupplementalMarket}=await mod('src/lib/supplemental-market.mjs');
const {toOriginalProvider,toSignupCatalog}=await mod('src/lib/market-view.mjs');
const {budgetPlans,lowestAdvertisedPlan}=await mod('src/lib/him-budget-plans.mjs');
const {providerHandoffUrl}=await mod('src/lib/provider-handoff.mjs');
const {checkMarketSelection}=await mod('src/lib/client/checkout-selection.mjs');
const {providerCitySales}=await mod('src/lib/provider-city-sales.mjs');
const {routeScope,postal}=await mod('src/lib/geographic-scope.mjs');
const {listSeoDispositions,isIndexable}=await mod('src/lib/seo-publication.mjs');
const {borderingShoppingAreas}=await mod('src/lib/template-shopping.mjs');
const out=resolve(process.argv[2]||'evidence/source-scope');mkdirSync(out,{recursive:true});
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const base=read('src/data/commercial/fin-wired-offer-evidence.json'),approved=read('src/data/commercial/partner-approved-offers.json');
const legacy=read('src/data/providers.json').providers;
const expected={...base.programs,...approved.programs};
const borders=JSON.parse(gunzipSync(readFileSync('src/data/research/bordering-zips.json.gz')));
const counts={},errors={},examples={},facts=new Map(),states=new Set();
const add=(k,n=1)=>counts[k]=(counts[k]||0)+n;
function check(ok,kind,scope,detail){if(ok)return;errors[kind]=(errors[kind]||0)+1;const rows=examples[kind]??=[];if(rows.length<25)rows.push({scope,detail});}
const positive=x=>typeof x==='number'&&Number.isFinite(x)&&x>0;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const program=p=>expected[p.slug==='tmobile-fiber'?'t-mobile-fiber':p.slug];
const scopeKeys=new Set(['published-guide','regional-example','select-market']);
const project=o=>({name:o.name,price:o.monthlyPrice,speed:o.downloadMbps,technology:o.technology??null,scope:o.priceScope,terms:o.priceNote,regular:o.regularPrice??null,upload:o.uploadMbps??null,contract:o.contract??null,contractTerms:o.contractTerms??null,speedEvidence:o.speedEvidence??null});
function auditMarket(kind,label,wired,extra=[],state=null,zip=null){
 add(kind+'Markets');const providers=[...wired,...extra];const catalog=toSignupCatalog(providers);
 check(new Set(providers.map(p=>p.slug)).size===providers.length,'duplicate_provider',label,providers.map(p=>p.slug));
 check(catalog.length===providers.filter(p=>!providerHandoffUrl(p.slug)).length,'handoff_catalog_count',label,catalog.length);
 if(zip){
   const e=new Map(getZipEvidence(zip).map(p=>[p.slug,p.technologies]));
   check(wired.length===e.size,'zip_provider_count',label,[wired.length,e.size]);
   for(const p of wired)check(same(p.technologies,e.get(p.slug)),'zip_technology',label,p.slug);
   const evidence=getPostalIdentity(zip);check(evidence?.state===state,'zip_state',label,state);
 }
 for(const p of providers){
  add(kind+'ProviderRows');
  const id=label+' '+p.slug,view=toOriginalProvider(p),direct=providerHandoffUrl(p.slug),checkout=catalog.find(c=>c.slug===p.slug),e=program(p);
  check(p.offers.length>0,'empty_offer_list',id,p.technologies);
  check(new Set(p.offers.map(o=>o.name)).size===p.offers.length,'duplicate_offer_name',id,p.offers.map(o=>o.name));
  const valid=p.offers.filter(o=>positive(o.monthlyPrice)),standard=valid.filter(o=>o.priceScope==='published-guide');
  const sorted=[...(standard.length?standard:valid)].sort((a,b)=>a.monthlyPrice-b.monthlyPrice),headline=sorted[0];
  check((headline?.monthlyPrice??null)===p.startingPrice,'headline_price',id,[headline?.monthlyPrice,p.startingPrice]);
  if(headline){
   check(headline.priceScope===p.startingPriceScope&&headline.priceNote===p.startingPriceNote,'headline_scope_or_terms',id,project(headline));
   const selected=p.offers.find(o=>o.monthlyPrice===p.startingPrice);
   check(selected&&same(project(selected),project(headline)),'card_equal_price_collision',id,[selected&&project(selected),project(headline)]);
   const legacyPlan=lowestAdvertisedPlan(view);
   check(legacyPlan?.name===headline.name&&legacyPlan?.promoPrice===headline.monthlyPrice,'budget_headline_projection',id,legacyPlan?.name);
   const city=providerCitySales(p).lowest?.offer;
   check(city&&city.monthlyPrice===Math.min(...valid.map(o=>o.monthlyPrice)),'provider_city_price',id,city?.name);
  } else add(kind+'QuoteOnlyProviderRows');
  check(direct?!checkout:checkout?.plans.length===p.offers.length,'handoff_or_plan_count',id,checkout?.plans.length);
  for(let i=0;i<p.offers.length;i++){
   const o=p.offers[i],row=project(o),key=JSON.stringify([p.slug,row]);
   add(kind+'OfferRows');if(!positive(o.monthlyPrice))add(kind+'QuoteOnlyOffers');
   check(o.monthlyPrice===null||positive(o.monthlyPrice),'invalid_price',id,row);
   check(scopeKeys.has(o.priceScope)&&typeof o.priceNote==='string'&&o.priceNote.trim().length>0,'missing_offer_conditions',id,row);
   check(o.regularPrice==null||positive(o.regularPrice),'invalid_regular_rate',id,row);
   check(!['spectrum','xfinity'].includes(p.slug)||o.technology==null,'unproved_mixed_technology',id,row);
   if(e){
    const plan=e.plans.find(x=>x.name===o.name);
    const quote=p.slug==='optimum'&&o.name==='Internet 500 Mbps'&&o.monthlyPrice===null&&o.technology==='cable'&&!p.technologies.includes('fiber');
    check(quote||!!plan&&plan.monthlyUsd===o.monthlyPrice&&plan.downloadMbps===o.downloadMbps,'approved_source_mismatch',id,row);
    if(plan&&state){
      const want=plan.marketSpecificPromotion?'select-market':e.states.length&&!e.states.includes(state)?'regional-example':'published-guide';
      check(o.priceScope===want,'wrong_regional_scope',id,[o.name,o.priceScope,want]);
    }
   }
   const v=view.plans[i];
   check(v.name===o.name&&v.promoPrice===o.monthlyPrice&&v.speed===o.downloadMbps&&v.priceScope===o.priceScope&&v.priceNote===o.priceNote,'card_plan_projection',id,row);
   if(!direct){const c=checkout?.plans[i];check(c?.name===o.name&&c?.price===o.monthlyPrice&&c?.speed===o.downloadMbps&&c?.priceNote===o.priceNote&&c?.priceScope===o.priceScope&&same(c?.speedEvidence??null,o.speedEvidence??null),'checkout_plan_projection',id,row);}
   if(zip)check(checkMarketSelection({providers:wired,wirelessOptions:extra},p.slug,o.name).ok===!direct,'zip_checkout_selection',id,o.name);
   let f=facts.get(key);if(!f){f={provider:p.slug,...row,occurrences:{},exampleScopes:{}};facts.set(key,f);}
   f.occurrences[kind]=(f.occurrences[kind]||0)+1;f.exampleScopes[kind]??=label;
  }
 }
}
try{
 const national=getNationalAdvertisedMarket(),extra=supplementalOffers();
 auditMarket('national','US',national,extra);
 for(const p of legacy){
  const n=national.find(x=>x.slug===p.slug),e=program(p);
  check(!!n&&!!e,'legacy_provider_missing',p.slug,null);
  if(!n||!e)continue;
  check(p.plans.length===n.offers.length,'legacy_plan_count',p.slug,[p.plans.length,n.offers.length]);
  for(const o of p.plans){add('legacyPlanRows');const m=n.offers.find(x=>x.name===o.name);check(!!m&&m.monthlyPrice===o.promoPrice&&m.downloadMbps===o.speed&&m.priceNote===o.priceNote&&m.priceScope===o.priceScope,'legacy_catalog_mismatch',p.slug,o.name);}
 }
 counts.nationalBudgetPlans=budgetPlans(legacy).length;
 for(const z of listZipCodes()){
  const m=getZipMarket(z);states.add(m.state);
  auditMarket('zip',z,m.providers,getSupplementalMarket([z]),m.state,z);
 }
 for(const state of [...states].sort()){
  const m=getStateMarket(state);auditMarket('state',state,m.providers,getSupplementalMarket(m.zips),state);
  add('stateBudgetPlanRows',budgetPlans(m.providers.map(toOriginalProvider),55).length);
 }
 for(const path of listCityRoutes()){
  const m=getCityMarket(path);if(m)auditMarket('city',path,m.providers,getSupplementalMarket(m.zips),m.state);
 }
 const routes=new Map(listSeoDispositions().map(r=>[r.path,r]));
 for(const r of routes.values()){
  if(!['INDEX','NOINDEX_FOLLOW'].includes(r.decision)||!['city','state','zip','neighborhood','historical-location'].includes(r.family))continue;
  const s=routeScope(r.path);if(!s){add('geoScopeUnavailable');continue;}
  add('geoScopesAudited');
  const local=new Set(s.zips);
  const areas=borderingShoppingAreas(r.path);check(areas.length<=6,'nearby_cap',r.path,areas.length);
  const seen=new Set();
  for(const a of areas){
   add('nearbyRows');const key=a.guidePath||'lookup:'+a.zip;
   check(!seen.has(key),'duplicate_nearby_guide',r.path,key);seen.add(key);
   check(!local.has(a.zip)&&local.has(a.from)&&(borders[a.from]||[]).includes(a.zip),'false_zip_adjacency',r.path,[a.from,a.zip]);
   check(postal(a.zip)?.state===a.state,'wrong_nearby_state',r.path,a.zip);
   const u=new URL(a.href,'https://homeinternetmatch.com');
   check(u.searchParams.get('zip')===a.zip,'wrong_nearby_zip_action',r.path,a.href);
   const dest=u.pathname.replace(/\/$/,'');
   if(dest!=='/zip-results'){const ds=routeScope(dest);check(ds?.zips.includes(a.zip)&&['INDEX','NOINDEX_FOLLOW'].includes(routes.get(dest)?.decision),'wrong_nearby_shopping_scope',r.path,a.href);}
   if(a.guidePath){add('nearbyCanonicalRows');const g=routeScope(a.guidePath);check(isIndexable(a.guidePath)&&g?.zips.includes(a.zip)&&a.guidePath!==s.path&&a.guidePath!==s.parent,'wrong_nearby_canonical_scope',r.path,a.guidePath);}
   else add('nearbyLookupOnlyRows');
  }
 }
}finally{
 const report={sourceCommit:base.sourceCommit,approvalDate:approved.approvalDate,counts,errors,examples,distinctOfferFacts:facts.size,limitations:['Source parity only: no current live provider eligibility or rates verified.','Occurrence counts describe source ZIP/state/city projections, not households or sales.','Rendered graph, browser, external provider freshness and release validation remain separate.']};
 writeFileSync(out+'/summary.json',JSON.stringify(report,null,2)+'\n');
 writeFileSync(out+'/offer-fact-ledger.json',JSON.stringify([...facts.values()],null,2)+'\n');
 console.log(JSON.stringify(report,null,2));
}
if(Object.keys(errors).length)process.exitCode=1;
