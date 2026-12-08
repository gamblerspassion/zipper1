import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initShopInternet} from '../src/lib/client/shop-internet.mjs';
import {assertAcceptedCheckoutTemplates} from './phase4-preservation-helper.mjs';
const read=p=>readFileSync(p,'utf8');
test('shared shopping CTAs preserve selected ZIP and geographic destination for dynamically rendered tool results and standard links',async()=>{
 const events=new Map(),winEvents=new Map(),navigations=[],storage=new Map();globalThis.sessionStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
 const link={setAttribute:(k,v)=>link[k]=v},button={addEventListener(){},setAttribute(k,v){this[k]=v},hidden:true},input={value:'',focus(){},select(){}},dialog={showModal(){dialog.open=true;},querySelector(){return null;}};
 const doc={getElementById:id=>({'shop-internet-dialog':dialog,'shop-zip':input}[id]||null),querySelector:()=>button,querySelectorAll:()=>[link],addEventListener:(name,fn)=>events.set(name,fn)};
 const win={location:{pathname:'/speed-test/',search:''},addEventListener:(name,fn)=>winEvents.set(name,fn)};
 const go=initShopInternet({doc,win,navigate:url=>navigations.push(url),resolve:async zip=>'/internet-providers/amherst-ma/?zip='+zip});
 const event=(extra={})=>({button:0,defaultPrevented:false,target:{closest:()=>link},preventDefault(){this.defaultPrevented=true;},...extra});
 let e=event();events.get('click')(e);assert.equal(dialog.open,true);assert.equal(e.defaultPrevented,true);await go('01002');winEvents.get('ps:results')();await Promise.resolve();assert.equal(link.href,'/internet-providers/amherst-ma/?zip=01002');assert.equal(button.textContent,'01002');assert.equal(button['aria-label'],'Change shopping ZIP 01002');
 const dynamicLink={};e=event({target:{closest:()=>dynamicLink}});events.get('click')(e);await Promise.resolve();assert.equal(navigations.at(-1),'/internet-providers/amherst-ma/?zip=01002');assert.equal(e.defaultPrevented,true);
 e=event({ctrlKey:true});events.get('click')(e);assert.equal(e.defaultPrevented,false);
 e=event({target:{closest:()=>null}});events.get('click')(e);assert.equal(e.defaultPrevented,false);
 delete globalThis.sessionStorage;
});
test('shopping links on primary guides and tools go to exact ZIP marketplace; genuine address actions remain',()=>{
 for(const f of ['src/components/BuyerGuide.astro','src/components/NationalProviderEvidence.astro','src/components/Footer.astro','src/pages/index.astro','src/pages/resources.astro','src/pages/low-income-internet.astro','src/pages/speed-test.astro'])assert.match(read(f),/href="\/zip-results\/" data-shop-internet/,f);
 assert.match(read('src/pages/speed-test.astro'),/href="\/check-availability"[^>]*>Check Availability at My Address/);
 assert.match(read('src/components/Footer.astro'),/href="\/check-availability">Check Availability/);
});
test('approved redesign and secure checkout templates retain exact bytes and functional contracts',()=>{
 assertAcceptedCheckoutTemplates();
});
test('dedicated marketplace uses a single location heading, while address and guide search keep their result headings',()=>{
 assert.match(read('src/pages/zip-results.astro'),/id="zip-shop-title"/);
 assert.match(read('src/pages/zip-results.astro'),/updateHeading\(\(e as CustomEvent\)\.detail\)/);
 assert.match(read('src/components/ProviderSearch.astro'),/showLocationHeading:mode!=='zip-results'&&mode!=='geographic'/);
 assert.match(read('src/lib/client/static-market.mjs'),/if\(showLocationHeading\)/);
 assert.match(read('src/lib/client/static-market.mjs'),/showLocationHeading=true/);
});
