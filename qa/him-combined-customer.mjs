import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const origin='http://127.0.0.1:4173',browser=await chromium.launch({headless:true});
const results=[],failures=[];
const paths=['/','/check-availability/','/internet-providers/','/internet-providers/ohio/','/internet-providers/oh/cincinnati-avondale/','/internet-providers/zip/01002/','/provider/spectrum/cincinnati-oh/','/internet-providers/cincinnati-oh/','/provider/spectrum/','/blog/','/privacy/','/contact/','/provider/starlink/','/provider/spectrum/ohio/','/provider/frontier/','/internet-monopoly-report/','/zip-results/?zip=45202','/zip-results/?zip=01002','/zip-results/?zip=00000'];
try {
  for(const width of [390,1440]){
    const ctx=await browser.newContext({viewport:{width,height:844},deviceScaleFactor:1});
    const mockReceipts=[]; let replyMode='match';
    await ctx.route('**/*',async route=>{
      const req=route.request();
      if(req.url()===origin+'/.netlify/functions/lead-receipt' && req.method()==='POST'){
        const payload=req.postDataJSON();
        assert.equal(payload.email,'qa@example.test');
        assert.equal(payload.provider_slug,'xfinity');
        assert.equal(payload.zip,'01002');
        assert.equal(payload.ssn,undefined);
        mockReceipts.push({ref:payload.order_ref,provider:payload.provider_slug,zip:payload.zip});
        return route.fulfill({status:replyMode==='not_sent'?503:200,contentType:'application/json',body:JSON.stringify(replyMode==='not_sent'?{status:'not_sent'}:{status:'acknowledged',order_ref:replyMode==='mismatch'?'WRONG-REFERENCE':payload.order_ref})});
      }
      if(!req.url().startsWith(origin+'/') || req.method()!=='GET') return route.abort();
      return route.continue();
    });
    const page=await ctx.newPage();
    page.setDefaultTimeout(12000);
    let errors=[];page.on('pageerror',e=>errors.push(e.message));
    for(const path of paths){
      errors=[];
      const row={width,path};
      try {
        const res=await page.goto(origin+path,{waitUntil:'domcontentloaded',timeout:45000});
        row.status=res.status();
        assert.equal(row.status,200,path);
        await page.locator('h1').first().waitFor({state:'visible'});
        if(path.startsWith('/zip-results/')&&(path.endsWith('45202')||path.endsWith('01002'))){
          const zip=path.slice(-5),slug=zip==='45202'?'spectrum':'xfinity';
          await page.waitForFunction(z=>document.querySelector('#ps-root')?.dataset.selectedZip===z,zip);
          const card=page.locator('#ps-results [data-signup-provider="'+slug+'"]:visible').first();
          await card.waitFor({state:'visible'});
          await card.click();
          await page.locator('#signup-modal.open').waitFor();
          assert.equal(await page.locator('#su-provider').inputValue(),slug,'Provider card preselection');
          assert.equal(await page.locator('#su-zip').inputValue(),zip,'Service ZIP continuity');
          const plan=page.locator('#su-plan-trigger');
          await plan.click();
          await page.locator('#su-plan-menu [role="option"]').first().click();
          assert.notEqual(await page.locator('#su-plan').inputValue(),'','Plan selection');
          await page.locator('#su-next-1').click();
          await page.locator('#su-fname').waitFor({state:'visible'});
          row.checkout='provider, ZIP, plan and next step verified';
          if(zip==='01002'){
            const previous=mockReceipts.length;
            for(const [id,value] of Object.entries({'su-fname':'QA','su-lname':'Synthetic','su-address':'123 Test Street','su-city':'Amherst','su-zip':'01002','su-phone':'4135550100','su-email':'qa@example.test','su-dob':'1990-01-01'}))await page.locator('#'+id).fill(value);
            await page.locator('#su-state').selectOption('MA');
            await page.locator('#su-adult').check();
            await page.locator('#su-next-2').click();
            await page.locator('#su-consent').waitFor({state:'visible'});
            await page.locator('#su-consent').check();
            await page.locator('#su-submit-btn').click();
            await page.locator('#su-success').waitFor({state:'visible'});
            assert.equal(mockReceipts.length,previous+1,'exactly one simulated dispatch');
            assert.equal((await page.locator('#su-order-ref').innerText()).trim(),'Order #'+mockReceipts.at(-1).ref);
            row.mockReceipt='matching acknowledgement and one synthetic request; no external transmission';
            await page.locator('#su-done').click();
          }else await page.locator('#su-close').click();
          if(width===390){
            const sticky=page.locator('.sticky-cta [data-direct-order]');
            await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight/2));
            await page.waitForTimeout(350);
            if(await sticky.isVisible()){
              await sticky.click();
              await page.locator('#signup-modal.open').waitFor();
              await page.locator('#su-provider').waitFor({state:'visible'});
              assert.equal(await page.locator('#su-order-zip').inputValue(),zip);
              assert(await page.locator('#su-provider option[value="'+slug+'"]').count());
              row.sticky='ZIP-scoped generic chooser verified';
              await page.locator('#su-close').click();
            }else row.sticky='not visible';
          }
        }
        if(path.endsWith('00000')){
          await page.waitForTimeout(500);
          assert.equal(await page.locator('#ps-results [data-signup-provider]:visible').count(),0,'Invalid ZIP must not produce order cards');
          row.invalidZip='no provider order cards';
        }
        row.metrics=await page.evaluate(()=>({scrollWidth:document.documentElement.scrollWidth,viewport:innerWidth,resources:performance.getEntriesByType('resource').filter(x=>x.name.startsWith(location.origin)).map(x=>({path:new URL(x.name).pathname,bytes:x.transferSize}))}));
        assert.equal(row.metrics.scrollWidth,width,'horizontal overflow');
          assert(!/import\s+[^\n]*from\s+['"]@lib\/geographic-scope\.mjs['"]/.test(await page.locator('body').innerText()),'visible source leak');
          row.errors=[...errors];
        if(errors.length)throw Error('Client errors: '+errors.join('; '));
      }catch(e){row.failure=String(e);failures.push({width,path,error:String(e)});}
      results.push(row);
      console.log('BROWSER',JSON.stringify({...row,metrics:row.metrics?{scrollWidth:row.metrics.scrollWidth,viewport:row.metrics.viewport,resourceCount:row.metrics.resources.length}:undefined}));
      await page.screenshot({path:'evidence/'+width+'-'+(path.replace(/[^a-z0-9]+/gi,'-')||'home')+'.png',fullPage:false}).catch(()=>{});
    }
    for(const mode of ['not_sent','mismatch']){
      replyMode=mode;const row={width,path:'/zip-results/?zip=01002',receiptScenario:mode};
      try{
        await page.goto(origin+row.path,{waitUntil:'domcontentloaded'});
        await page.waitForFunction(()=>document.querySelector('#ps-root')?.dataset.selectedZip==='01002');
        await page.locator('#ps-results [data-signup-provider="xfinity"]:visible').first().click();
        await page.locator('#signup-modal.open').waitFor();
        await page.locator('#su-plan-trigger').click();
        await page.locator('#su-plan-menu [role="option"]').first().click();
        await page.locator('#su-next-1').click();
        for(const [id,value] of Object.entries({'su-fname':'QA','su-lname':'Synthetic','su-address':'123 Test Street','su-city':'Amherst','su-zip':'01002','su-phone':'4135550100','su-email':'qa@example.test','su-dob':'1990-01-01'}))await page.locator('#'+id).fill(value);
        await page.locator('#su-state').selectOption('MA');await page.locator('#su-adult').check();
        await page.locator('#su-next-2').click();await page.locator('#su-consent').check();
        const before=mockReceipts.length;const dialog=page.waitForEvent('dialog').then(async d=>{const msg=d.message();await d.accept();return msg;});
        await page.locator('#su-submit-btn').click();const msg=await dialog;
        assert.equal(mockReceipts.length,before+1);
        assert(!(await page.locator('#su-success').isVisible()),'false success');
        assert.equal(await page.locator('#su-submit-btn').isDisabled(),mode==='mismatch');
        if(mode==='mismatch')assert(msg.includes(mockReceipts.at(-1).ref),'reference missing from ambiguous response');
        row.result='no false confirmation; correct retry state';await page.locator('#su-close').click();
      }catch(e){row.failure=String(e);failures.push(row);}
      results.push(row);console.log('RECEIPT',JSON.stringify(row));
    }
    await ctx.close();
  }
} finally {fs.writeFileSync('evidence/browser-results.json',JSON.stringify(results,null,2));await browser.close();}
assert.deepEqual(failures,[]);