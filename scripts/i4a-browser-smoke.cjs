const {chromium}=require('/tmp/i4a-browser/node_modules/playwright');
const fs=require('node:fs');
const base='http://127.0.0.1:4321';
(async()=>{
const browser=await chromium.launch({headless:true});
const results=[];
try {
for(const width of [390,1440]){
const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
await context.route('**/*',route=>{
 const req=route.request(); const url=new URL(req.url());
 if(url.origin===base && ['GET','HEAD'].includes(req.method())) return route.continue();
 return route.abort();
});
const page=await context.newPage();
let errors=[];page.on('pageerror',e=>errors.push(String(e)));
const routes=['/'];
let response=await page.goto(base,{waitUntil:'domcontentloaded',timeout:60000});
if(!response||!response.ok()) throw Error('Homepage failed '+response?.status());
const discovered=await page.locator('a[href]').evaluateAll(els=>els.map(e=>e.getAttribute('href')).filter(x=>x&&x.startsWith('/')&&!x.startsWith('//')&&!x.includes('#')));
for(const pattern of [/^\/providers\/?$/,/^\/internet-deals\/?$/,/^\/speed-test\/?$/,/^\/check-availability\/?$/,/^\/zip-results\/?$/]){const match=discovered.find(x=>pattern.test(x));if(match&&!routes.includes(match))routes.push(match);}
for(const [i,path] of routes.entries()){
 errors=[];
 try{
 const res=await page.goto(base+path,{waitUntil:'domcontentloaded',timeout:60000});
 await page.evaluate(()=>document.fonts.ready);
 await page.waitForTimeout(750);
 const metrics=await page.evaluate(()=>({title:document.title,h1:document.querySelector('h1')?.innerText,scrollWidth:document.documentElement.scrollWidth,viewport:innerWidth,brokenImages:[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.getAttribute('src'))}));
 await page.screenshot({path:'browser-evidence/'+width+'-'+i+'.png',fullPage:true,timeout:30000});
 results.push({width,path,status:res?.status(),...metrics,errors:[...errors]});
 }catch(e){results.push({width,path,failure:String(e)});}
 fs.writeFileSync('browser-evidence/results.json',JSON.stringify(results,null,2));
}
await context.close();
}
}finally{await browser.close();}
if(results.some(r=>r.failure||r.status!==200||r.scrollWidth>r.viewport||r.errors?.length)) process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
