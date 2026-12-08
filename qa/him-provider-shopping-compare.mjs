import {chromium} from 'playwright';import assert from 'node:assert/strict';import fs from 'node:fs';import {STARLINK_AGENT_URL} from '../src/lib/provider-handoff.mjs';
const origin='http://127.0.0.1:4173',label=process.argv[2],browser=await chromium.launch(),rows=[];
const samples=[['national','/provider/spectrum/','spectrum'],['national','/provider/frontier/','frontier'],['state','/provider/spectrum/ohio/','spectrum'],['city','/provider/spectrum/cincinnati-oh/','spectrum'],['external','/provider/starlink/','starlink']];
try{for(const width of [390,1440])for(const [family,path,slug] of samples){
 const ctx=await browser.newContext({viewport:{width,height:844}});await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')&&r.request().method()==='GET'?r.continue():r.abort());
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const r=await page.goto(origin+path,{waitUntil:'networkidle'});assert.equal(r.status(),200,path);
 const heading=await page.locator('h1').first().innerText();
 if(label==='candidate'){
  const bodyText=await page.locator('body').innerText();
  assert(!/import\s+[^\n]*from\s+['"]@lib\/geographic-scope\.mjs['"]/.test(bodyText),'Visible stray import on '+path);
  if(family==='national'){assert.equal(await page.locator('.provider-coverage-jump').getAttribute('href'),'#provider-coverage');assert.equal(await page.locator('#provider-coverage').count(),1);}
 }
 const body=await page.locator('main').evaluate(el=>{const clone=el.cloneNode(true);clone.querySelectorAll('script,style,.provider-compare-note,.pcs-local-link').forEach(x=>x.remove());clone.querySelectorAll('.provider-hero-actions a').forEach(x=>{if(x.textContent.trim()==='Check local coverage')x.remove()});clone.querySelectorAll('.pcs-heading p').forEach(x=>x.remove());return clone.textContent.replace(/\s+/g,' ').trim();});
 const controls=await page.locator('main [data-signup-provider],main [data-provider-handoff]').evaluateAll(xs=>xs.map(x=>({provider:x.getAttribute('data-signup-provider')||x.getAttribute('data-provider-handoff'),plan:x.getAttribute('data-signup-plan'),href:x.getAttribute('href')})));
 const links=await page.locator('main a[href]').evaluateAll(xs=>xs.filter(x=>x.textContent.trim()!=='Check local coverage'&&!x.classList.contains('provider-coverage-jump')).map(x=>x.getAttribute('href')).sort());
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);assert.deepEqual(errors,[]);
 const first=page.locator('main [data-signup-provider="'+slug+'"]:visible,main [data-provider-handoff="'+slug+'"]:visible').first();await first.waitFor();
 const firstPlan=page.locator('#provider-plans [data-signup-provider],#local-plans [data-signup-provider]').first();const planPosition=await firstPlan.count()?(await firstPlan.boundingBox())?.y:null;
 await page.screenshot({path:'evidence/'+label+'-'+family+'-'+slug+'-'+width+'.png'});
 if(family==='external'){assert.equal(await first.getAttribute('href'),STARLINK_AGENT_URL);assert.equal(await first.getAttribute('target'),'_blank');}
 else{
  await first.click();await page.locator('#signup-modal.open').waitFor();assert.equal(await page.locator('#su-provider').inputValue(),slug);await page.locator('#su-close').click();
 }
 if(label==='candidate'&&family==='city'){const link=page.locator('.pcs-local-link');assert.equal(await link.getAttribute('href'),'#local-provider-guide');assert.equal(await page.locator('#local-provider-guide').count(),1);}
 rows.push({width,family,path,heading,body,controls,links,planPosition});await ctx.close();
}}finally{await browser.close();fs.writeFileSync('evidence/'+label+'.json',JSON.stringify(rows,null,2));}
console.log(JSON.stringify(rows.map(({body,controls,links,...r})=>({...r,textLength:body.length,controls:controls.length,links:links.length}))));
