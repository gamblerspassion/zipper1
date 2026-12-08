import {chromium} from 'playwright';import assert from 'node:assert/strict';import {gzipSync} from 'node:zlib';import fs from 'node:fs';
const origin='http://127.0.0.1:4173',label=process.argv[2],browser=await chromium.launch(),out=[];
try{for(const width of [390,1440]){
 const ctx=await browser.newContext({viewport:{width,height:844}});await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')&&r.request().method()==='GET'?r.continue():r.abort());const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const res=await page.goto(origin+'/',{waitUntil:'networkidle'});assert.equal(res.status(),200);const raw=await res.body();
 const input=page.locator('.home-conversion-hero .search-bar input'),button=page.locator('.home-conversion-hero .search-bar button');await input.waitFor();const bbox=await input.boundingBox();assert(bbox.y+bbox.height<844,'ZIP input must be above fold');
 const cards=await page.locator('#compare-providers [data-signup-provider]').count(),stateLinks=await page.locator('.home-state-directory a').count(),faqCount=await page.locator('.faq-question').count();
 const content=await page.locator('main > section').evaluateAll(sections=>sections.filter(el=>!el.classList.contains('home-conversion-hero')).map(el=>{
  const clone=el.cloneNode(true);
  clone.querySelectorAll('script,style').forEach(x=>x.remove());
  // Only the shopping section's heading and introductory copy were deliberately rewritten.
  if(el.id==='compare-providers')clone.querySelector('.home-offer-heading')?.remove();
  return {text:clone.textContent.replace(/\s+/g,' ').trim(),links:[...clone.querySelectorAll('a[href]')].map(a=>[a.getAttribute('href'),a.textContent.replace(/\s+/g,' ').trim()]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)))};
 }).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))));
 assert(content.length>=8,'Expected substantial homepage sections');
 const firstCard=page.locator('#compare-providers [data-signup-provider]').first();const cardBox=await firstCard.boundingBox();assert(cardBox,'First order control must be visible');
 const featuredPrice=await page.locator('.home-conversion-hero .hero-subtitle').innerText();assert(/1 Gig fiber from \$[\d.]+\/mo in qualifying markets/.test(featuredPrice),featuredPrice);
 const row={content,featuredPrice,firstOrderY:cardBox.y,width,htmlBytes:raw.length,gzipBytes:gzipSync(raw,{level:6}).length,zipInputY:bbox.y,firstShoppingY:(await page.locator('#compare-providers').boundingBox()).y,cards,stateLinks,faqCount};assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
 await page.screenshot({path:'evidence/'+label+'-'+width+'.png'});await page.screenshot({path:'evidence/'+label+'-'+width+'-full.png',fullPage:true});await input.fill('01002');await button.click();await page.waitForURL(u=>u.searchParams.get('zip')==='01002',{timeout:15000});assert.equal(new URL(page.url()).searchParams.get('zip'),'01002');
 row.destination=new URL(page.url()).pathname;assert.deepEqual(errors,[]);out.push(row);await ctx.close();
}}finally{await browser.close();fs.writeFileSync('evidence/'+label+'.json',JSON.stringify(out,null,2));}console.log(JSON.stringify(out.map(({content,...row})=>({...row,preservedSections:content.length}))));
