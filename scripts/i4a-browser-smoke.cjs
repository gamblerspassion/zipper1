const {chromium}=require('/tmp/i4a-browser/node_modules/playwright');
const fs=require('node:fs');
const base='http://127.0.0.1:4321';
const out='browser-evidence';
async function scrollAndSettle(page) {
 await page.waitForLoadState('load',{timeout:30000});
 await page.evaluate(()=>document.fonts.ready);
 let y=0,steps=0;
 while(steps++<160){
   const state=await page.evaluate(()=>({height:document.documentElement.scrollHeight,vh:innerHeight,y:scrollY}));
   if(y>=state.height-state.vh) break;
   y=Math.min(y+Math.floor(state.vh*.70),state.height-state.vh);
   await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),y);
   await page.waitForTimeout(180);
 }
 await page.waitForTimeout(800);
 await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
 await page.waitForTimeout(700);
 await page.evaluate(()=>Promise.race([Promise.allSettled([...document.images].filter(i=>i.getBoundingClientRect().width>0&&i.getBoundingClientRect().height>0&&i.complete).map(i=>i.decode())),new Promise(r=>setTimeout(r,4000))]));
}
(async()=>{
 const browser=await chromium.launch({headless:true});
 const results=[];
 try {
 for(const width of [390,1440]){
  const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
  await context.route('**/*',route=>{
    const req=route.request(), url=new URL(req.url());
    if(url.origin===base && ['GET','HEAD'].includes(req.method())) return route.continue();
    return route.abort();
  });
  const page=await context.newPage();
  let errors=[];page.on('pageerror',e=>errors.push(String(e)));
  const routes=['/'];
  let response=await page.goto(base,{waitUntil:'domcontentloaded',timeout:60000});
  if(!response||!response.ok())throw Error('Homepage failed '+response?.status());
  const discovered=await page.locator('a[href]').evaluateAll(els=>els.map(e=>e.getAttribute('href')).filter(x=>x&&x.startsWith('/')&&!x.startsWith('//')&&!x.includes('#')));
  for(const pattern of [/^\/providers\/?$/,/^\/internet-deals\/?$/,/^\/speed-test\/?$/,/^\/check-availability\/?$/,/^\/zip-results\/?$/]){
   const match=discovered.find(x=>pattern.test(x));
   if(match){const canonical=match.replace(/\/?$/,'/');if(!routes.includes(canonical))routes.push(canonical);}
  }
  for(const [i,path] of routes.entries()){
   errors=[];
   try{
    const res=await page.goto(base+path,{waitUntil:'domcontentloaded',timeout:60000});
    await scrollAndSettle(page);
    const metrics=await page.evaluate(()=>{
     const laidOut=e=>e.getClientRects().length>0&&e.getBoundingClientRect().height>0;
     const visible=e=>{for(let n=e;n;n=n.parentElement){const s=getComputedStyle(n);if(s.display==='none'||s.visibility==='hidden'||Number(s.opacity)<.95)return false;}return laidOut(e);};
     const reveals=[...document.querySelectorAll('.reveal')].filter(laidOut);
     const hidden=reveals.filter(e=>!visible(e)).map(e=>({tag:e.tagName,heading:e.innerText.trim().slice(0,100),class:e.className}));
     const main=document.querySelector('main')||document.body;
     const sections=[...main.querySelectorAll('section')].filter(laidOut).map(e=>({heading:e.querySelector('h2,h3')?.innerText||'',height:Math.round(e.getBoundingClientRect().height),visible:visible(e),visibleText:[...e.querySelectorAll('h1,h2,h3,p,li,a,button')].filter(visible).map(x=>x.innerText.trim()).join(' ').length}));
     return {title:document.title,h1:document.querySelector('h1')?.innerText,scrollWidth:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth),viewport:innerWidth,documentHeight:document.documentElement.scrollHeight,revealCount:reveals.length,hiddenReveals:hidden,sections,brokenImages:[...document.images].filter(i=>laidOut(i)&&visible(i)&&i.getAttribute('src')&&(!i.complete||!i.naturalWidth)).map(i=>i.getAttribute('src'))};
    });
    const blankSections=metrics.sections.filter(x=>x.height>240&&x.heading&&(!x.visible||x.visibleText<10));
    await page.screenshot({path:out+'/'+width+'-'+i+'.png',fullPage:true,timeout:30000});
    await page.screenshot({path:out+'/'+width+'-'+i+'-viewport.png',timeout:30000});
    const result={width,path,status:res?.status(),...metrics,blankSections,errors:[...errors]};
    results.push(result);
    console.log(JSON.stringify({width,path,status:result.status,revealCount:result.revealCount,hiddenReveals:result.hiddenReveals.length,blankSections:result.blankSections.length,sections:result.sections.length,scrollWidth:result.scrollWidth}));
   }catch(e){results.push({width,path,failure:String(e)});}
   fs.writeFileSync(out+'/results.json',JSON.stringify(results,null,2));
  }
  await context.close();
 }
 }finally{await browser.close();}
 if(!results.length||results.some(r=>r.failure||r.status!==200||r.scrollWidth>r.viewport||r.errors?.length||r.hiddenReveals?.length||r.blankSections?.length))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
