import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {detailedResearchPanel} from '../src/lib/client/fin-research-panel.mjs';
import {geographicGuides} from '../src/lib/client/static-market.mjs';
// DOM contract harness; actual browser rendering is a separate acceptance gate.
class Element {
 constructor(tag){this.tagName=tag;this.children=[];this._text='';this.events={};this.attributes={};}
 append(...children){this.children.push(...children);}
 replaceChildren(...children){this._text='';this.children=children;}
 set textContent(v){this._text=String(v);this.children=[];}
 get textContent(){return this._text+this.children.map(c=>c.textContent??String(c)).join(' ');}
 setAttribute(k,v){this.attributes[k]=v;}
 addEventListener(k,cb){this.events[k]=cb;}
}
const find=(e,tag)=>[...(e.tagName===tag?[e]:[]),...e.children.flatMap(c=>typeof c==='object'?find(c,tag):[])];
globalThis.document={createElement:tag=>new Element(tag)};
globalThis.fetch=async url=>{try{const data=JSON.parse(readFileSync('public'+url,'utf8'));return {ok:true,status:200,json:async()=>data};}catch{return {ok:false,status:404};}};
const wait=()=>new Promise(resolve=>setTimeout(resolve,10));
for(const zip of ['45240','14208','10301','10001','10046','00000'])test('Automatically visible research and associated guides: '+zip,async()=>{const research=detailedResearchPanel(zip,{visible:true}),guides=geographicGuides(zip,{visible:true});await wait();assert.equal(research.tagName,'section');assert.equal(guides.tagName,'section');assert.doesNotMatch(research.textContent,/Loading|could not be loaded/);assert.doesNotMatch(guides.textContent,/Loading|could not be loaded/);for(const a of find(guides,'a'))assert.ok(a.href.endsWith('zip='+zip));if(zip==='45240'){assert.match(research.textContent,/Internet coverage by network/);assert.match(research.textContent,/Fastest reported network speeds/);assert.match(research.textContent,/Compare neighboring ZIP areas/);assert.ok(find(research,'table').length===3);assert.match(research.textContent,/Spectrum/);assert.ok(find(guides,'a').length>0);}if(zip==='00000'){assert.match(research.textContent,/No direct ZIP-area research/);assert.match(guides.textContent,/No published named guide/);}});
test('Address-check disclosure remains opt-in',()=>{const research=detailedResearchPanel('45240'),guides=geographicGuides('45240');assert.equal(research.tagName,'details');assert.equal(guides.tagName,'details');assert.ok(research.events.toggle);assert.ok(guides.events.toggle);});
