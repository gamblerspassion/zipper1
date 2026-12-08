import {chromium} from 'playwright';
import assert from 'node:assert/strict';import {writeFileSync} from 'node:fs';
import {listSeoDispositions} from '../src/lib/seo-publication.mjs';
import {articleShoppingTargets} from '../src/lib/him-editorial-shopping.mjs';
const origin='http://127.0.0.1:4173';
const registry=listSeoDispositions(),pair=registry.find(r=>r.family==='comparison'&&r.decision==='INDEX'&&!/att-air|starlink|tmobile-5g/.test(r.path))?.path;
const wirelessPair='/compare/att-air-vs-starlink';
assert(pair);
const routes=['/movers','/deals','/affordable-internet','/high-speed-internet','/fastest-internet','/no-contract-internet','/home-internet','/best-internet','/provider/spectrum','/provider/spectrum/ohio','/deals/frontier',pair,wirelessPair,'/wireless-internet','/cheap-internet/oh','/bill-analyzer','/quiz','/speed-test','/blog/cheap-internet-plans','/blog/internet-setup-moving-guide','/blog/frontier-internet-review'];
const browser=await chromium.launch(),results=[],failures=[];
try{
 for(const width of [390,1440]){
  const ctx=await browser.newContext({viewport:{width,height:844}});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')&&r.request().method()==='GET'?r.continue():r.abort());
  const page=await ctx.newPage();page.setDefaultTimeout(15000);
  let errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const path of routes){
   errors=[];const row={path,width};
   try{
    const res=await page.goto(origin+path+'/',{waitUntil:'domcontentloaded',timeout:45000});assert.equal(res.status(),200);
    await page.locator('h1').first().waitFor({state:'visible'});
    const order=async selector=>{const a=page.locator(selector).first();await a.waitFor({state:'visible'});const provider=await a.getAttribute('data-signup-provider'),plan=await a.getAttribute('data-signup-plan');assert(provider&&plan);await a.click();await page.locator('#signup-modal.open').waitFor();assert.equal(await page.locator('#su-provider').inputValue(),provider);assert.equal(await page.locator('#su-plan').inputValue(),plan);await page.locator('#su-close').click();return {provider,plan};};
    if(['/movers','/fastest-internet','/no-contract-internet','/deals/frontier','/provider/spectrum',pair].includes(path))row.order=await order('[data-signup-provider][data-signup-plan]:visible');
    if(path===wirelessPair){const a=page.locator('[data-signup-provider="att-air"]:visible').first();await a.click();await page.locator('#signup-modal.open').waitFor();assert.equal(await page.locator('#su-provider').inputValue(),'att-air');await page.locator('#su-close').click();const handoff=page.locator('a[data-provider-handoff="starlink"]:visible').first();assert.match(await handoff.getAttribute('href'),/^https:\/\//);assert.equal(await handoff.getAttribute('target'),'_blank');row.order='AT&T Air provider chooser and separate Starlink direct handoff';}
    if(path==='/bill-analyzer'){await page.locator('#current-speed').fill('100');await page.locator('#current-price').fill('100');await page.locator('#current-zip').fill('01002');await page.locator('#analyze-btn').click();await page.locator('#bill-results').waitFor({state:'visible'});row.order=await order('#bill-results [data-signup-provider][data-signup-plan]:visible');}
    if(path==='/quiz'){for(const [i,v] of ['1','basic','3','0','50'].entries())await page.locator('.quiz-question[data-q="'+(i+1)+'"] [data-value="'+v+'"]').click();await page.locator('#quiz-results').waitFor({state:'visible'});row.order=await order('#quiz-results [data-signup-provider][data-signup-plan]:visible');}
    if(path.startsWith('/blog/')){const target=articleShoppingTargets[path.split('/').at(-1)][0];assert.equal(await page.locator('.finish-article-end .btn-cta').getAttribute('href'),target);row.articleCTA=target;}
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,'horizontal overflow');
    row.metrics=await page.evaluate(()=>({htmlTransferBytes:performance.getEntriesByType('navigation')[0]?.transferSize??null,localResourceTransferBytes:performance.getEntriesByType('resource').filter(x=>x.name.startsWith(location.origin)).reduce((n,x)=>n+x.transferSize,0),resourceCount:performance.getEntriesByType('resource').length,domElements:document.getElementsByTagName('*').length}));
    assert.deepEqual(errors,[]);
   }catch(e){row.failure=String(e);failures.push(row);}
   results.push(row);console.log('COMMERCIAL_BROWSER',JSON.stringify(row));
  }
  await ctx.close();
 }
}finally{writeFileSync('evidence/commercial-browser.json',JSON.stringify({results,failures},null,2));await browser.close();}
assert.equal(failures.length,0,JSON.stringify(failures));
