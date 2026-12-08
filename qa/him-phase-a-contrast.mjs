import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
const origin='http://127.0.0.1:4173',browser=await chromium.launch(),rows=[];
try {
 for(const width of [360,390,768,1440]){
  const ctx=await browser.newContext({viewport:{width,height:844}});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')&&r.request().method()==='GET'?r.continue():r.abort());
  const page=await ctx.newPage();
  await page.goto(origin+'/',{waitUntil:'networkidle'});
  const row=await page.evaluate(()=>{
   const expected={'.him-steps':'rgb(243, 246, 249)','.him-situations':'rgb(255, 255, 255)','.him-buying':'rgb(243, 246, 249)','.him-benefits':'rgb(255, 255, 255)','.him-resources':'rgb(11, 45, 107)','.him-states':'rgb(243, 246, 249)','.home-network':'rgb(255, 255, 255)','.him-faq':'rgb(243, 246, 249)'};
   const sections=Object.entries(expected).map(([selector,want])=>({selector,want,actual:getComputedStyle(document.querySelector(selector)).backgroundColor}));
   const rgb=s=>s.match(/[\d.]+/g)?.map(Number);
   const lum=rgb=>rgb.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
   const composite=(a,b)=>a.slice(0,3).map((v,i)=>v*(a[3]??1)+b[i]*(1-(a[3]??1)));
   const background=e=>{const chain=[];for(let n=e;n;n=n.parentElement){const c=rgb(getComputedStyle(n).backgroundColor);if(c?.length>=3)chain.unshift(c);}return chain.reduce((b,a)=>composite(a,b),[255,255,255]);};
   const samples=[];
   const selectors=['.home-network h2','.home-network .home-network-grid strong','.home-network .home-network-grid h3','.home-network .home-network-grid p','.home-network .home-network-grid span','.home-network .container>p','.home-network .container>p a','.him-resources h2','.him-resources .section-subtitle','.him-resources .card h4','.him-resources .card a','.him-buying .him-buying-grid p','.home-brand-section .home-provider-note'];
   for(const selector of selectors)for(const el of document.querySelectorAll(selector)){
    if(!el.getClientRects().length)continue;
    const bg=background(el),fg=composite(rgb(getComputedStyle(el).color),bg),a=lum(fg),b=lum(bg);
    samples.push({selector,text:el.textContent.trim().slice(0,100),ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)});
   }
   return {sections,samples,scrollWidth:document.documentElement.scrollWidth,scenarioLinks:[...document.querySelectorAll('.trigger-grid a')].map(a=>a.getAttribute('href'))};
  });
  rows.push({width,...row});await page.screenshot({path:'evidence/phase-a-home-'+width+'.png',fullPage:true});
  assert.equal(row.scrollWidth,width);
  for(const s of row.sections)assert.equal(s.actual,s.want,s.selector);
  assert(row.samples.length>0);
  assert.deepEqual(row.samples.filter(s=>s.ratio<4.5),[],'Sampled lower-page text contrast below 4.5:1');
  assert.deepEqual(row.scenarioLinks,['/movers/','/high-speed-internet/','/affordable-internet/','/get-connected/']);
  for(const path of row.scenarioLinks)assert.equal((await ctx.request.get(origin+path)).status(),200,path);
  await ctx.close();
 }
} finally {writeFileSync('evidence/phase-a-contrast.json',JSON.stringify(rows,null,2));await browser.close();}
