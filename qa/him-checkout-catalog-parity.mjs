import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {packSignupCatalog,unpackSignupCatalog} from '../src/lib/signup-catalog-codec.mjs';
import {getNationalAdvertisedMarket,listZipCodes,getZipMarket,getStateMarket,listCityRoutes,getCityMarket} from '../src/lib/commercial-market.mjs';
import {getSupplementalMarket} from '../src/lib/supplemental-market.mjs';
import {supplementalOffers} from '../src/lib/supplemental-catalog.mjs';
import {toSignupCatalog} from '../src/lib/market-view.mjs';
const html=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const cache=new Map(),totals={records:0,oldBytes:0,newBytes:0,oldGzip:0,newGzip:0};
function check(rows){
 const original=JSON.stringify(toSignupCatalog(rows)),packed=JSON.stringify(packSignupCatalog(JSON.parse(original)));
 assert.deepEqual(unpackSignupCatalog(JSON.parse(packed)),JSON.parse(original));
 const a=html(original),b=html(packed);
 let sizes=cache.get(original);if(!sizes){sizes={oldBytes:Buffer.byteLength(a),newBytes:Buffer.byteLength(b),oldGzip:gzipSync(a,{level:6}).length,newGzip:gzipSync(b,{level:6}).length};cache.set(original,sizes);}
 totals.records++;for(const k in sizes)totals[k]+=sizes[k];
 return sizes;
}
const national=check([...getNationalAdvertisedMarket(),...supplementalOffers()]);
for(const z of listZipCodes())check([...getZipMarket(z).providers,...getSupplementalMarket([z])]);
for(const p of listCityRoutes()){const m=getCityMarket(p);if(m)check(m.providers);}
for(const s of 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ')){const m=getStateMarket(s);if(m)check(m.providers);}
assert.deepEqual(unpackSignupCatalog(packSignupCatalog([])),[]);
assert.throws(()=>packSignupCatalog([{slug:'test',unexpected:true}]));
assert.throws(()=>unpackSignupCatalog([2]));
assert(totals.newBytes<totals.oldBytes*.85,'Expected meaningful HTML reduction');
assert(totals.newGzip<totals.oldGzip,'Compressed catalog must improve');
console.log(JSON.stringify({national,totals,uniqueCatalogs:cache.size,rawReduction:1-totals.newBytes/totals.oldBytes,gzipReduction:1-totals.newGzip/totals.oldGzip},null,2));
