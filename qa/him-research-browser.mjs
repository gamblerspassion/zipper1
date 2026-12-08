import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const origin='http://127.0.0.1:4173',browser=await chromium.launch();
try{
 for(const width of [390,1440]){
  for(const [zip,slug] of [['45202','spectrum'],['01002','xfinity']]){
   const ctx=await browser.newContext({viewport:{width,height:844}}),requests=[],errors=[];
   await ctx.route('**/*',route=>route.request().url().startsWith(origin+'/')&&route.request().method()==='GET'?route.continue():route.abort());
   const page=await ctx.newPage();page.on('request',r=>requests.push(r.url()));page.on('pageerror',e=>errors.push(e.message));
   const res=await page.goto(origin+'/zip-results/?zip='+zip,{waitUntil:'domcontentloaded'});
   assert.equal(res.status(),200);
   const card=page.locator('#ps-results [data-signup-provider="'+slug+'"]:visible').first();
   await card.waitFor();
   await page.locator('.additional-provider-card').first().waitFor();
   assert.equal(requests.filter(u=>u.includes('/data/markets/research-cards-')).length,1);
   assert.equal(requests.filter(u=>u.includes('/data/fin-research/')).length,0,'Detailed research must not load in initial shopping viewport');
   await card.click();await page.locator('#signup-modal.open').waitFor();
   assert.equal(await page.locator('#su-provider').inputValue(),slug);
   assert.equal(await page.locator('#su-zip').inputValue(),zip);
   await page.locator('#su-close').click();
   const panel=page.locator('.zip-detailed-research.zip-research-visible');
   await panel.scrollIntoViewIfNeeded();
   await panel.getByRole('heading',{name:'Internet coverage by network'}).waitFor();
   await panel.getByRole('heading',{name:'Fastest reported network speeds'}).waitFor();
   assert.equal(requests.filter(u=>u.includes('/data/fin-research/')).length,1,'Detailed research loads once when approached');
   assert.deepEqual(errors,[]);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   console.log(JSON.stringify({width,zip,additionalCards:await page.locator('.additional-provider-card').count(),deferredDetail:true,exactProvider:slug,errors}));
   await ctx.close();
  }
 }
}finally{await browser.close();}
