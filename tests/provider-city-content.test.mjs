import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {listTemplatePaths,getTemplateMarket} from '../src/lib/template-market.mjs';
import {listSupplementalExpansionPaths,getSupplementalExpansionFamily,supplementalGeography,supplementalLocalContext} from '../src/lib/supplemental-local.mjs';
import {supplementalProvider} from '../src/lib/supplemental-catalog.mjs';
import {providerCityIntelligence,providerCityFaqs} from '../src/lib/provider-city-intelligence.mjs';
import {zipResearchProfile} from '../src/lib/fin-research.mjs';
import {internet4AllMetadata} from '../src/lib/i4a-metadata.mjs';
import {shoppingCopy} from '../src/lib/supplemental-copy.mjs';
const read=p=>readFileSync(p,'utf8');
test('nationwide provider-city guidance is evidence-based, purchase-focused and catalog-preserving',()=>{
 const stats={pages:0,faqs:0,localSpeedExamples:0,coverageContrasts:0,comparableValue:0,upgradeExamples:0,matchedWiredContext:0,withoutRecordedWired:0};
 const paths=[...listTemplatePaths('provider-city'),...listSupplementalExpansionPaths().filter(p=>getSupplementalExpansionFamily(p)==='provider-city')];
 for(const path of paths){const supplemental=getSupplementalExpansionFamily(path)==='provider-city';const m=supplemental?supplementalGeography(path):getTemplateMarket(path);const provider=supplemental?supplementalProvider(m.slug):m.providers[0],zips=supplemental?m.zips:m.zipCodes;const original=JSON.stringify(provider);const location=m.name+', '+(m.st||m.state);const d=providerCityIntelligence({path,provider,zips});const faqs=providerCityFaqs(provider,zips,location);
  assert.ok(d.covered.length>0,path);assert.equal(faqs.length,5);assert.ok(faqs.every(f=>f.question.includes(location)&&f.answer.length>30));assert.ok(faqs[0].answer.includes(`${d.covered.length} of ${d.scope.length}`));assert.doesNotMatch(JSON.stringify(faqs),/ZIP (search|lookup) above|enter your service ZIP above/i);assert.ok(faqs[3].answer.includes(provider.slug==='starlink'?'directly to Starlink':'Order Now'));assert.equal(JSON.stringify(provider),original);
  assert.ok(d.wiredContextCount+d.noWiredEvidence<=d.profileCount&&d.profileCount<=d.covered.length);if(d.wiredContextCount)stats.matchedWiredContext++;if(d.noWiredEvidence)stats.withoutRecordedWired++;
  if(d.speedRows.length){assert.ok(d.covered.includes(d.speedZip));const profile=zipResearchProfile(d.speedZip);for(const row of d.speedRows)assert.deepEqual([row.name,row.download,row.upload],profile.speed[row.technology]);stats.localSpeedExamples++;}
  if(d.contrast.length){for(const g of d.contrast){assert.ok(d.covered.includes(g.high.zip)&&d.covered.includes(g.low.zip)&&g.high.zip!==g.low.zip);assert.ok(g.gap>=10);assert.equal(Number((g.high.network[1]-g.low.network[1]).toFixed(2)),g.gap);}stats.coverageContrasts++;}
  if(d.value){assert.ok(provider.offers.includes(d.value));assert.ok(['fiber','cable'].includes(d.value.technology));assert.ok(!d.value.speedEvidence);stats.comparableValue++;}
  if(d.upgrade){assert.ok(provider.offers.includes(d.upgrade)&&provider.offers.includes(d.entry));assert.equal(d.upgrade.priceScope,d.entry.priceScope);assert.equal(d.upgrade.priceNote,d.entry.priceNote);assert.equal(d.upgradeCost,Number((d.upgrade.monthlyPrice-d.entry.monthlyPrice).toFixed(2)));stats.upgradeExamples++;}
  const meta=internet4AllMetadata(path);assert.ok(meta.description.startsWith('Shop '+provider.name+' in '),path);assert.match(meta.description,/View plans/);stats.pages++;stats.faqs+=faqs.length;
 }
 assert.equal(stats.pages,24976);assert.ok(stats.localSpeedExamples>0&&stats.coverageContrasts>0&&stats.comparableValue>0&&stats.upgradeExamples>0);console.log(stats);
});
test('same provider-city FAQ model is visible and used for schema; no sales component changes',()=>{const wired=read('src/pages/provider/[slug]/[market].astro'),legacy=read('src/pages/[...legacy].astro'),supp=read('src/components/SupplementalLanding.astro');assert.match(wired,/providerCity\?providerCityFaqs\(p,c.zips,location\)/);assert.match(wired,/schema=\{generateFAQSchema\(faqs\)\}/);assert.match(wired,/faqs.map\(f=>/);assert.match(legacy,/generateFAQSchema\(copy.faqs\)/);assert.match(supp,/faqs.map\(f=>/);const path=listSupplementalExpansionPaths().find(p=>getSupplementalExpansionFamily(p)==='provider-city');const c=supplementalLocalContext(path);assert.deepEqual(shoppingCopy(c).faqs.slice(0,5),providerCityFaqs(c.provider,c.displayedZips.map(v=>v.zip),c.location));assert.ok(shoppingCopy(c).faqs.length>5);assert.match(read('src/components/ProviderCityIntelligence.astro'),/technology-level FCC reported speed examples/);});
