const {chromium}=require('/tmp/i4a-browser/node_modules/playwright');
const fs=require('node:fs');
const out='browser-evidence', base='http://127.0.0.1:4321';
const {routes}=JSON.parse(fs.readFileSync('audit-site/audit-routes.json','utf8'));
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
 for(const width of [390,1440]){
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
     const main=document.querySelector('main');
     const reveals=[...document.querySelectorAll('.reveal')].filter(laidOut);
     const sections=[...main.querySelectorAll('h2')].filter(visible).map(e=>e.innerText.trim()).filter(Boolean);
     return {title:document.title,h1:[...main.querySelectorAll('h1')].filter(visible).map(e=>e.innerText.trim()),main:!!main,sectionHeadings:sections,revealCount:reveals.length,hiddenReveals:reveals.filter(e=>!visible(e)).length,scrollWidth:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth),viewport:innerWidth,documentHeight:document.documentElement.scrollHeight,robots:document.querySelector('meta[name=robots]')?.content,canonical:document.querySelector('link[rel=canonical]')?.href,brokenImages:[...document.images].filter(e=>visible(e)&&e.complete&&!e.naturalWidth&&e.getAttribute('src')).map(e=>e.getAttribute('src')).slice(0,30)};
    });
    Object.assign(row,m,{status:res?.status()});
    row.pass=row.status===200&&row.h1.length===1&&row.main&&row.robots==='noindex, nofollow'&&row.scrollWidth<=width+1&&!row.hiddenReveals&&!errors.length&&!failedAssets.length&&!row.brokenImages.length;
    const label=path.replace(/^\/+|\/+$/g,'').replaceAll('/','__')||'home';
    await page.screenshot({path:out+'/'+width+'-'+label+'.png',fullPage:true,timeout:30000});
    await page.screenshot({path:out+'/'+width+'-'+label+'-viewport.png',timeout:30000});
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
