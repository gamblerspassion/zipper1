const {chromium}=require('/tmp/i4a-browser/node_modules/playwright');
const fs=require('node:fs');
const out='browser-evidence', base='http://127.0.0.1:4321';
const {routes,files,sourceSHA256}=JSON.parse(fs.readFileSync('audit-site/audit-routes.json','utf8'));
const crypto=require('node:crypto');
if(sourceSHA256!=='ccbeb011f5567dbb21049c5c2e246a95b2578750a50ada111431408770da7183')throw Error('Wrong source');
for(const f of files){if(crypto.createHash('sha256').update(fs.readFileSync('audit-site/'+f.path)).digest('hex')!==f.sha256)throw Error('Manifest mismatch '+f.path);}
async function settle(page){
 await page.waitForLoadState('load',{timeout:30000});
 await page.evaluate(()=>document.fonts.ready);
 let y=0;
 for(let i=0;i<180;i++){
  const {h,v}=await page.evaluate(()=>({h:document.documentElement.scrollHeight,v:innerHeight}));
  if(y>=h-v)break;
  y=Math.min(y+Math.floor(v*.8),h-v);
  await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),y);
  await page.waitForTimeout(110);
 }
 await page.waitForTimeout(500);
 await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
 await page.waitForTimeout(400);
}
(async()=>{
 const browser=await chromium.launch({headless:true});
 const results=[];
 try{
 for(const width of [320,390,768,1440]){
  const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block',reducedMotion:'reduce'});
  await context.route('**/*',route=>{
   const req=route.request(),u=new URL(req.url());
   if(!['GET','HEAD'].includes(req.method()))return route.abort();
   if(u.origin===base||['fonts.googleapis.com','fonts.gstatic.com'].includes(u.hostname))return route.continue();
   return route.abort();
  });
  for(const path of routes){
   const page=await context.newPage(), errors=[], failedAssets=[];
   page.on('pageerror',e=>errors.push(String(e)));
   page.on('response',r=>{if(r.url().startsWith(base+'/')&&r.status()>=400&&['script','stylesheet','image','document'].includes(r.request().resourceType()))failedAssets.push({url:r.url().slice(base.length),status:r.status()});});
   let row={width,path,errors,failedAssets};
   try{
    const res=await page.goto(base+path,{waitUntil:'domcontentloaded',timeout:60000});
    await settle(page);
    const m=await page.evaluate(()=>{
     const laidOut=e=>e.getClientRects().length>0&&e.getBoundingClientRect().height>0;
     const visible=e=>{for(let n=e;n;n=n.parentElement){const s=getComputedStyle(n);if(s.display==='none'||s.visibility==='hidden'||Number(s.opacity)<.95)return false;}return laidOut(e);};
     const main=document.querySelector('main')||document.body;
     const reveals=[...document.querySelectorAll('.reveal')].filter(laidOut);
     const offers=[...main.querySelectorAll('.i4a-offer-row')].filter(visible).map(e=>{const m=e.querySelector('.pc-col-metrics'),a=e.querySelector('.pc-col-actions'),t=[...e.querySelectorAll('.pc-metric-value strong')].map(n=>({text:n.innerText,overflow:n.scrollWidth>n.clientWidth+1,rect:n.getBoundingClientRect().toJSON(),font:getComputedStyle(n).fontSize}));const card=e.getBoundingClientRect();return {width:card.width,height:card.height,metrics:m?.getBoundingClientRect().toJSON(),actions:a?.getBoundingClientRect().toJSON(),texts:t};}); const decorativeMaps=main.querySelectorAll('.local-shop-hero .shopping-geography').length; const sections=[...main.querySelectorAll('h2')].filter(visible).map(e=>e.innerText.trim()).filter(Boolean);
     const firstOffer=main.querySelector('.i4a-offer-row'); const hero=main.querySelector('.local-shop-hero');return {firstOfferY:firstOffer?.getBoundingClientRect().top,heroHeight:hero?.getBoundingClientRect().height,offers,decorativeMaps,title:document.title,h1:[...main.querySelectorAll('h1')].filter(visible).map(e=>e.innerText.trim()),main:!!main,sectionHeadings:sections,revealCount:reveals.length,hiddenReveals:reveals.filter(e=>!visible(e)).length,scrollWidth:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth),viewport:innerWidth,documentHeight:document.documentElement.scrollHeight,robots:document.querySelector('meta[name=robots]')?.content,canonical:document.querySelector('link[rel=canonical]')?.href,brokenImages:[...document.images].filter(e=>visible(e)&&e.complete&&!e.naturalWidth&&e.getAttribute('src')).map(e=>e.getAttribute('src')).slice(0,30)};
    });
    Object.assign(row,m,{status:res?.status()});
    row.pass=row.status===200&&row.h1.length===1&&row.main&&row.robots==='noindex, nofollow'&&row.scrollWidth<=width+1&&!row.hiddenReveals&&!errors.length&&!failedAssets.length&&!row.brokenImages.length&&!row.decorativeMaps&&(!path.startsWith('/internet-providers/')||row.offers.length>0)&&!row.offers.some(o=>o.texts.some(t=>t.overflow)||(width<=768&&(o.metrics?.width<o.width*.9||o.actions?.width<o.width*.9)));
    const label=path.replace(/^\/+|\/+$/g,'').replaceAll('/','__').replace(/[^a-zA-Z0-9_-]/g,'_')||'home';
    await page.screenshot({path:out+'/'+width+'-'+label+'.png',fullPage:true,timeout:30000});
    await page.screenshot({path:out+'/'+width+'-'+label+'-viewport.png',timeout:30000}); if(width===390||width===1440){const first=page.locator('.i4a-offer-row').first(); if(await first.count()&&await first.locator('.pc-view-plans-btn').count()){await first.scrollIntoViewIfNeeded();await page.screenshot({path:out+'/'+width+'-'+label+'-offers.png',timeout:30000});const button=first.locator('.pc-view-plans-btn');await button.click({timeout:5000});const dialog=page.locator('.pc-modal-overlay:visible .pc-modal');await dialog.waitFor({state:'visible',timeout:5000});await page.screenshot({path:out+'/'+width+'-'+label+'-plans.png',timeout:30000});await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden',timeout:5000});row.modalPassed=true;}}
   }catch(e){row.failure=String(e);row.pass=false;}
   results.push(row);await page.close();
   fs.writeFileSync(out+'/results.json',JSON.stringify(results,null,2));
   console.log(JSON.stringify({width,path,pass:row.pass,status:row.status,sections:row.sectionHeadings?.length,hidden:row.hiddenReveals,overflow:row.scrollWidth-width,errors:row.errors.length,failedAssets:row.failedAssets.length}));
  }
  await context.close();
 }
 }finally{await browser.close();}
 if(!results.length||results.some(r=>!r.pass))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
