import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const origin='http://127.0.0.1:4173',label=process.argv[2],browser=await chromium.launch(),rows=[];
const samples=[['state','/internet-providers/ohio/'],['city','/internet-providers/cincinnati-oh/'],['neighborhood','/internet-providers/oh/cincinnati-avondale/'],['zip','/internet-providers/zip/01002/']];
try{for(const width of [390,1440])for(const [family,path] of samples){
 const ctx=await browser.newContext({viewport:{width,height:844}});await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')&&r.request().method()==='GET'?r.continue():r.abort());
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const r=await page.goto(origin+path,{waitUntil:'networkidle'});assert.equal(r.status(),200,path);
 const hero=page.locator('.local-shop-hero'),action=hero.locator('.search-bar input,.local-exact-shop').first();await action.waitFor();const h=await hero.boundingBox(),a=await action.boundingBox();
 const staticOffer=page.locator('#static-providers,.local-offers-heading').first(),offers=await staticOffer.boundingBox();
 const content=await page.locator('main').evaluate(el=>{
  const clone=el.cloneNode(true);clone.querySelectorAll('.local-shop-hero,script,style').forEach(x=>x.remove());
  return clone.textContent.replace(/\s+/g,' ').trim();
 });
 const row={content,width,family,path,heading:await hero.locator('h1').innerText(),scope:await hero.locator('.local-shop-copy>p').innerText(),heroHeight:h.height,actionY:a.y,offerY:offers?.y??null,cards:await page.locator('[data-signup-provider]').count(),links:await page.locator('main a[href]').evaluateAll(xs=>xs.map(x=>x.getAttribute('href')).sort()),overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),errors};
 assert(!row.overflow);assert(a.y+a.height<=844);assert.deepEqual(errors,[]);
 await page.screenshot({path:'evidence/'+label+'-'+family+'-'+width+'.png'});
 if(family==='zip'){assert.equal(await action.getAttribute('href'),path+'?zip=01002');}
 else{await action.fill('01002');await hero.locator('.search-bar button').click();await page.waitForURL(u=>u.searchParams.get('zip')==='01002',{timeout:15000});row.destination=new URL(page.url()).pathname;}
 rows.push(row);await ctx.close();
}}finally{await browser.close();fs.writeFileSync('evidence/'+label+'.json',JSON.stringify(rows,null,2));}
console.log(JSON.stringify(rows.map(({links,content,...r})=>({...r,links:links.length}))));
