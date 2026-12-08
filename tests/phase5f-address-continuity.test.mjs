import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {updatedAddressSearchUrl} from '../src/lib/client/zip-routing.mjs';
import {selectedShopZip} from '../src/lib/client/shop-internet.mjs';
test('changing the ZIP within an address result replaces stale URL context while preserving unrelated parameters',()=>{
 const url=new URL(updatedAddressSearchUrl('/check-availability/','?zip=45240&utm_source=test&addr=old&place=old','#get-connected','25 Main St, Amherst, MA 01002-1234'),'https://example.test');
 assert.equal(url.searchParams.get('zip'),'01002');assert.equal(url.searchParams.get('utm_source'),'test');assert.equal(url.hash,'#get-connected');assert.equal(url.searchParams.has('addr'),false);assert.equal(url.searchParams.has('place'),false);assert.doesNotMatch(url.href,/Main|Amherst/);
 assert.equal(selectedShopZip(url.pathname,url.search,'45240'),'01002');
});
test('a named-place search clears old ZIP and location query values; no raw street or place query is serialized',()=>{
 assert.equal(updatedAddressSearchUrl('/zip-results/','?zip=45240&addr=old&place=old','','Amherst, MA'),'/zip-results/');
 assert.equal(updatedAddressSearchUrl('/check-availability/','?zip=45240','','25 Main Street'),'/check-availability/');
});
test('in-page address and marketplace searches synchronize location; free-text search is not a native GET control',()=>{
 const search=readFileSync('src/components/ProviderSearch.astro','utf8');assert.match(search,/mode==='address'\)history\.replaceState\(history\.state,'',updatedAddressSearchUrl/);assert.match(search,/mode==='zip-results'\)history\.replaceState\(history\.state,'',updatedAddressSearchUrl/);
 const shared=readFileSync('src/components/SearchBar.astro','utf8');const input=shared.match(/<input\b[\s\S]*?\/>/)[0];assert.doesNotMatch(input,/\bname\s*=/);
});
