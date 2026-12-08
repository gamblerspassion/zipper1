import test from 'node:test';import assert from 'node:assert/strict';
import {neighborhoodDirectory,neighborhoodLinks,cheapStateGuide} from '../src/lib/him-neighborhood-directory.mjs';
import {listSeoDispositions,getSeoDisposition} from '../src/lib/seo-publication.mjs';
import {routeScope} from '../src/lib/geographic-scope.mjs';
test('every indexable neighborhood has exactly one evidence-backed existing directory host',()=>{
 const expected=listSeoDispositions().filter(r=>r.family==='neighborhood'&&r.decision==='INDEX').map(r=>r.path).sort();
 const {assignments,byParent}=neighborhoodDirectory();assert.deepEqual(assignments.map(r=>r.path).sort(),expected);
 const cache=new Map(),scope=p=>{if(!cache.has(p))cache.set(p,routeScope(p));return cache.get(p);};
 let city=0,state=0;
 for(const row of assignments){const s=scope(row.path),t=scope(row.target);assert.equal(s.state,t.state,row.path);assert(['INDEX','NOINDEX_FOLLOW'].includes(getSeoDisposition(row.target)?.decision),row.target);assert(neighborhoodLinks(row.target).some(r=>r.path===row.path));if(row.kind==='recorded-city-parent'){city++;assert.equal(s.parent,t.path);assert.equal(t.family,'city');assert(s.zips.some(z=>t.zips.includes(z)));}else{state++;assert.equal(t.family,'state');assert.equal(row.sharedZipCount,0);}}
 let budget=0;for(const r of listSeoDispositions().filter(r=>r.family==='state'&&r.decision==='INDEX')){const state=scope(r.path);const link=cheapStateGuide(r.path);assert.equal(link,'/cheap-internet/'+state.state.toLowerCase()+'/',r.path);budget++;}
 assert.equal(budget,51);
 assert.equal(cheapStateGuide('/internet-providers/cincinnati-oh'),null);
 console.log('NEIGHBORHOOD_ASSIGNMENTS',JSON.stringify({total:expected.length,city,state,hosts:byParent.size,stateBudgetLinks:budget}));
});
