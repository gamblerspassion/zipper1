import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
const origin='http://127.0.0.1:4173',browser=await chromium.launch(),rows=[];
const paths=['/providers/','/provider/spectrum/','/internet-providers/cincinnati-oh/','/internet-providers/ohio/','/internet-providers/zip/01002/','/internet-providers/oh/cincinnati-avondale/','/internet-types/fiber/'];
try{
 for(const width of [390,1440]){
  const ctx=await browser.newContext({viewport:{width,height:844}});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')&&r.request().method()==='GET'?r.continue():r.abort());
  const page=await ctx.newPage();
  for(const path of paths){
   const r=await page.goto(origin+path,{waitUntil:'domcontentloaded'});
   assert.equal(r.status(),200,path);
   assert.equal(await page.locator('.cmap-controls').count(),0,path);
   const summaries=page.locator('[data-coverage-summary]');
   for(const el of await summaries.all()){
    assert.equal(await el.locator('a[href="/coverage-map/"]').count(),1,path);
    assert.equal(await el.locator('a[href="/check-availability/"]').count(),1,path);
   }
   rows.push({width,path,summaries:await summaries.count(),interactiveControls:0});
  }
  await page.goto(origin+'/coverage-map/',{waitUntil:'networkidle'});
  assert.equal(await page.locator('.cmap-controls').count(),1);
  const image=page.locator('.cmap-image');assert(await image.evaluate(el=>el.complete&&el.naturalWidth>0));
  await page.locator('.cmap-state').selectOption('OH');
  await page.waitForFunction(()=>{const el=document.querySelector('.cmap-image');return el.src.endsWith('-OH.svg')&&el.complete&&el.naturalWidth>0;});
  rows.push({width,path:'/coverage-map/',interactiveControls:1,state:'OH'});
  await ctx.close();
 }
}finally{writeFileSync('evidence/phase-a-coverage.json',JSON.stringify(rows,null,2));await browser.close();}
