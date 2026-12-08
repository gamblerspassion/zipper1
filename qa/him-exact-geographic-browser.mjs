import {chromium} from 'playwright';
import assert from 'node:assert/strict';import {writeFileSync} from 'node:fs';
import {listTemplatePaths,getTemplateMarket} from '../src/lib/template-market.mjs';
import {listSupplementalExpansionPaths,getSupplementalExpansionFamily,supplementalLocalContext} from '../src/lib/supplemental-local.mjs';
import {getZipMarket} from '../src/lib/commercial-market.mjs';
import {getSupplementalMarket} from '../src/lib/supplemental-market.mjs';
import {guideOfferFact,eligibleZipOrder} from '../src/lib/client/geographic-selection.mjs';
const origin='http://127.0.0.1:4173',cases=[],results=[];
const zipMarket=z=>({...getZipMarket(z),zip:z,wirelessOptions:getSupplementalMarket([z])});
for(const family of ['city','neighborhood','zip']){
 const candidates=listTemplatePaths(family);
 for(const path of candidates){const m=getTemplateMarket(path);if(!m?.providers.length)continue;
  const zip=m.zipCodes.find(z=>{const r=zipMarket(z);return r.providers.length&& (family==='zip'||m.providers.some(p=>p.offers.some(o=>!eligibleZipOrder(r,p.slug,o.name,guideOfferFact(o)))));});
  if(zip){cases.push({family,path,zip});break;}
 }
}
for(const path of listSupplementalExpansionPaths()){if(getSupplementalExpansionFamily(path)!=='city')continue;const c=supplementalLocalContext(path);const zip=c.displayedZips.find(v=>getSupplementalMarket([v.zip]).length)?.zip;if(zip){cases.push({family:'supplemental-city',path,zip});break;}}
assert.equal(cases.length,4,JSON.stringify(cases));
const browser=await chromium.launch();
try {
 for(const width of [390,1440]){
  const ctx=await browser.newContext({viewport:{width,height:844}});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')&&r.request().method()==='GET'?r.continue():r.abort());
  const page=await ctx.newPage();page.setDefaultTimeout(15000);
  for(const row of cases){
   const market=zipMarket(row.zip);const url=origin+row.path+'/?zip='+row.zip;
   assert.equal((await page.goto(url,{waitUntil:'domcontentloaded'})).status(),200,row.path);
   await page.waitForFunction(z=>document.querySelector('#ps-root')?.dataset.selectedZip===z,row.zip);
   assert.equal(await page.locator('[data-area-offers]').isVisible(),false,row.path);
   const expected=[...market.providers,...market.wirelessOptions].map(p=>p.slug);
   const shown=await page.locator('#ps-results [data-signup-provider],#ps-results [data-provider-handoff]').evaluateAll(els=>[...new Set(els.map(e=>e.dataset.signupProvider||e.dataset.providerHandoff))]);
   assert.deepEqual(shown.sort(),expected.sort(),row.path);
   const links=await page.locator('[data-guide-offer]').evaluateAll(els=>els.map(e=>({provider:e.dataset.signupProvider,plan:e.dataset.signupPlan,fact:e.dataset.guideOffer,zip:e.dataset.marketZip})));
   for(const a of links){assert(eligibleZipOrder(market,a.provider,a.plan,a.fact),JSON.stringify(a));assert.equal(a.zip,row.zip);}
   const redirects=await page.locator('a[href="#local-offer-entry"]').evaluateAll(els=>els.filter(e=>e.textContent==='See plans in ZIP '+document.querySelector('#ps-root').dataset.selectedZip).length);
   if(['city','neighborhood'].includes(row.family))assert(redirects>0,row.path);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,row.path);
   results.push({...row,width,providers:shown,matchingComparisonLinks:links.length,redirectedActions:redirects});
   const cta=page.locator('#ps-results [data-signup-provider]:visible').first();
   if(await cta.count()){const provider=await cta.getAttribute('data-signup-provider');await cta.click();await page.locator('#signup-modal.open').waitFor();assert.equal(await page.locator('#su-provider').inputValue(),provider);assert.equal(await page.locator('#su-zip').inputValue(),row.zip);await page.locator('#su-close').click();}
   await page.goto(origin+row.path+'/?zip=00000',{waitUntil:'domcontentloaded'});await page.locator('[data-zip-scope-note]').waitFor({state:'visible'});assert.equal(await page.locator('[data-area-offers]').isVisible(),true);assert.equal(await page.locator('#ps-root').getAttribute('data-selected-zip'),null);
  }
  await ctx.close();
 }
}finally{writeFileSync('evidence/exact-geographic-browser.json',JSON.stringify({cases,results},null,2));await browser.close();}
