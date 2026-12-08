import fs from 'node:fs';
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {additionalProviderRows,cardModel} from '../src/lib/additional-provider-model.mjs';
import {lookupZip} from '../src/lib/client/static-market.mjs';
import {loadCardResearch} from '../src/lib/client/research-card-loader.mjs';
const refs=JSON.parse(fs.readFileSync('public/data/markets/provider-references.json','utf8')),src='public/data/fin-research';
const counts={records:0,cards:0,oldWeightedBytes:0,newWeightedBytes:0,oldCompressedTotal:0,newCompressedTotal:0,shards:0};
const oldFetch=globalThis.fetch;
globalThis.fetch=async url=>{try{const data=JSON.parse(fs.readFileSync('public'+url,'utf8'));return {ok:true,status:200,json:async()=>data}}catch(e){if(e.code==='ENOENT')return {ok:false,status:404};throw e;}};
try{
 for(const file of fs.readdirSync(src).filter(x=>/^zip-\d{3}\.json$/.test(x)).sort()){
  const raw=fs.readFileSync(src+'/'+file),data=JSON.parse(raw),compact=fs.readFileSync('public/data/markets/research-cards-'+file.slice(4));
  const a=gzipSync(raw,{level:6}).length,b=gzipSync(compact,{level:6}).length;
  counts.shards++;counts.oldCompressedTotal+=a;counts.newCompressedTotal+=b;counts.oldWeightedBytes+=a*Object.keys(data).length;counts.newWeightedBytes+=b*Object.keys(data).length;
  for(const [zip,record] of Object.entries(data)){
   const market=await lookupZip(zip),active=market?[...market.providers,...market.wirelessOptions].map(p=>p.slug):[];
   const projected=await loadCardResearch(zip);
   for(const excluded of [[],active]){
    const expected=additionalProviderRows(record,refs,excluded).map(cardModel).filter(Boolean),actual=additionalProviderRows(projected,refs,excluded).map(cardModel).filter(Boolean);
    assert.deepEqual(actual,expected,zip);if(excluded===active)counts.cards+=actual.length;
   }
   counts.records++;
  }
 }
 assert.equal(counts.records,32765);assert.equal(await loadCardResearch('00000'),null);assert.equal(await loadCardResearch('invalid'),null);
 assert(counts.newWeightedBytes<counts.oldWeightedBytes*.1,'Expected >90% reduction');
 console.log(JSON.stringify({...counts,oldMean:counts.oldWeightedBytes/counts.records,newMean:counts.newWeightedBytes/counts.records,reduction:1-counts.newWeightedBytes/counts.oldWeightedBytes},null,2));
}finally{globalThis.fetch=oldFetch;}
