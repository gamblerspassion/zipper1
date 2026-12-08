import {chromium} from 'playwright';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const origin='http://127.0.0.1:4173',browser=await chromium.launch(),results=[];
try{
 for(const width of [390,1440])for(const path of ['/','/internet-providers/cincinnati-oh/','/internet-providers/zip/01002/','/provider/spectrum/','/deals/']){
  const ctx=await browser.newContext({viewport:{width,height:844}});
  await ctx.addInitScript(()=>{window.__himTimers=[];const orig=window.setInterval;window.setInterval=function(fn,ms,...args){window.__himTimers.push({ms,callback:String(fn).slice(0,500)});return orig.call(this,fn,ms,...args);};});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')&&r.request().method()==='GET'?r.continue():r.abort());
  const page=await ctx.newPage();await page.goto(origin+path,{waitUntil:'load',timeout:60000});
  const before=await page.evaluate(()=>({timers:window.__himTimers.filter(t=>/firedTime|time_on_page|timeCheckpoints/.test(t.callback)).length,animations:[...document.querySelectorAll('.pl-ring,.pl-dot')].map(el=>getComputedStyle(el).animationPlayState),bytes:performance.getEntriesByType('resource').filter(e=>e.name.startsWith(location.origin)).reduce((s,e)=>s+e.transferSize,0)}));
  assert.equal(before.timers,0,path);assert(before.animations.every(s=>s==='paused'),path);
  await page.evaluate(()=>window.showPageLoader('Finding providers…'));
  const active=await page.evaluate(()=>[...document.querySelectorAll('.pl-ring,.pl-dot')].map(el=>getComputedStyle(el).animationPlayState));
  assert(active.every(s=>s==='running'),path);
  await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')));
  assert.equal(await page.locator('#page-loader').getAttribute('aria-hidden'),'true');
  results.push({width,path,...before,active});console.log('IDLE_PERF',JSON.stringify(results.at(-1)));await ctx.close();
 }
}finally{writeFileSync('evidence/idle-performance.json',JSON.stringify(results,null,2));await browser.close();}
