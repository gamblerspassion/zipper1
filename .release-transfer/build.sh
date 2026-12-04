#!/usr/bin/env bash
set -euo pipefail
archive="$(mktemp -t i4a-release-XXXXXX.zip)"
trap 'rm -f "$archive"' EXIT
cat .release-transfer/part-*.bin > "$archive"
printf '%s  %s\n' 'a39a822ee88d011eff5da145876320d111f1032464a22fc9990799f21cae7792' "$archive" | sha256sum -c -
mkdir -p release
unzip -q -o "$archive" -d release
cd release
node --input-type=module - <<'JS'
import fs from 'node:fs';
import crypto from 'node:crypto';
const manifest = JSON.parse(fs.readFileSync('RELEASE_MANIFEST.json','utf8'));
if (Object.keys(manifest).length !== 1222) throw new Error('Wrong manifest count');
for (const [path, hash] of Object.entries(manifest)) {
 if (crypto.createHash('sha256').update(fs.readFileSync(path)).digest('hex') !== hash) throw new Error('Checksum mismatch: '+path);
}
console.log('Verified all 1222 deployment-source files.');
JS
# Apply the verified signup, receiver, favicon and performance changes.
cd ..
printf '%s  %s\n' '10415f52fedb7028ab565ea0c9677debf3220a88ded51a97f1e7e7a7d70efbde' 'corrections/changes.patch' | sha256sum -c -
printf '%s  %s\n' 'f0debd50802f9b83fbb4cdef14ee2784f87dd37722d87ed6d25062e4f98718e8' 'corrections/favicons.zip' | sha256sum -c -
patch -p1 -d release --batch --forward < corrections/changes.patch
unzip -oq corrections/favicons.zip 'public/*' -d release
cd release
node --input-type=module - <<'JS'
import fs from 'node:fs';
import crypto from 'node:crypto';
const m=JSON.parse(fs.readFileSync('../corrections/manifest.json','utf8'));
for(const [p,h] of Object.entries(m))if(crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')!==h)throw new Error('Correction mismatch '+p);
console.log('Verified correction overlay: '+Object.keys(m).length+' files');
JS
printf '%s  %s\n' 'cdc27e40c88dbe2372fa40fa7cdd56aa5071163b0b607566bd822e9f495d76c7' '../corrections/approved-cards-v4.json' | sha256sum -c -
node ../corrections/apply-approved-cards-v4.mjs
printf '%s  %s\n' '9e73f3b04e2ce2d22202079e2616e6874a79be8d48d8b1746588dde48fb93f1b' '../corrections/geographic-recovery/restore-release-baseline.mjs' | sha256sum -c -
node ../corrections/geographic-recovery/restore-release-baseline.mjs
printf '%s  %s\n' '4880ba5c4fa81e28c7c79daf72f806412e3e98fcb0b55106c6fd338f7700b334' '../corrections/geographic-recovery/apply-phase2-integrated.mjs' | sha256sum -c -
node ../corrections/geographic-recovery/apply-phase2-integrated.mjs
printf '%s  %s\n' '012138fda61213ebbb11963a7a34815f5a1161009ad407f44c58d52f5963911c' '../corrections/geographic-recovery/apply-phase3-content.mjs' | sha256sum -c -
node ../corrections/geographic-recovery/apply-phase3-content.mjs
printf '%s  %s\n' '1de24e52c56f4f1ae15f2467b82d58b3c85641ecfb4b7445e4c977f76726ff13' '../corrections/geographic-recovery/apply-phase3-expansion.mjs' | sha256sum -c -
node ../corrections/geographic-recovery/apply-phase3-expansion.mjs
printf '%s  %s\n' '851f1ade4216fa2592823b0bff4aa988ba029086554bfece52390a47644a15eb' '../corrections/geographic-recovery/apply-phase3-neighborhood.mjs' | sha256sum -c -
node ../corrections/geographic-recovery/apply-phase3-neighborhood.mjs
printf '%s  %s\n' '227244a15ccb8a8f10af80f932d5d1e8cb256e3dc6d6b79aae3732864982e8d1' '../corrections/geographic-recovery/apply-phase3-directory.mjs' | sha256sum -c -
node ../corrections/geographic-recovery/apply-phase3-directory.mjs
printf '%s  %s\n' '97a8df97381884ea3dab991d7dc8fb2dd87ca91cea95f8135d168f912cfae686' '../corrections/geographic-recovery/apply-final-seo.mjs' | sha256sum -c -
node ../corrections/geographic-recovery/apply-final-seo.mjs
printf '%s  %s\n' '5d2a2236d268a2847fdfb25fa467f1167d789182e06d78e065d72efa75378fc5' '../corrections/geographic-recovery/apply-independent-zip.mjs' | sha256sum -c -
node ../corrections/geographic-recovery/apply-independent-zip.mjs
printf '%s  %s\n' '83868444a67892b7bfeb526d60c22b72cd16f0cba8963f1de9572f190401ebc5' '../corrections/geographic-recovery/apply-geo-closeout.mjs' | sha256sum -c -
node ../corrections/geographic-recovery/apply-geo-closeout.mjs
printf '%s  %s\n' '60884eff1b8aed1b8159f5141123a031f64c54cb0b0a31d6ef8798d8f376c6c7' '../corrections/geographic-recovery/apply-provider-city-4b.mjs' | sha256sum -c -
node ../corrections/geographic-recovery/apply-provider-city-4b.mjs
printf '%s  %s\n' 'c6ce01c1b9f55ada73ba1f22ec64a5454e13a732c23cc776ed2feff5fe9c7190' '../corrections/geographic-recovery/apply-provider-city-branding.mjs' | sha256sum -c -
node ../corrections/geographic-recovery/apply-provider-city-branding.mjs
printf '%s  %s\n' '38fd6dba64cb785835e530a81fe20508ea1e6160c54ac1a090a73db1962ac24c' '../corrections/geographic-recovery/apply-provider-city-content.mjs' | sha256sum -c -
node ../corrections/geographic-recovery/apply-provider-city-content.mjs
printf '%s  %s\n' 'b1c9fc4afb77c5f219d339f1fab41ceb6138ebd3b749e18e6c185a106138559f' '../corrections/geographic-recovery/apply-release-final-publication.mjs' | sha256sum -c -
node ../corrections/geographic-recovery/apply-release-final-publication.mjs
# Reconcile the seven supplemental cheap-state shopping routes with publication policy.
node --input-type=module - <<'JS'
import fs from 'node:fs';
import crypto from 'node:crypto';
const file='src/lib/seo-publication.mjs';
let source=fs.readFileSync(file,'utf8');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
if(sha(source)!=='73689b14f5acb01b12db0d93ea5bf613aecdde6941ab3b4c6aec435632ac4bfe')throw Error('Unexpected reviewed publication source');
function edit(s,a,b){if(s.split(a).length!==2)throw Error('Unexpected publication source: '+a);return s.replace(a,b);}
source=edit(source,"getCommercialProviders,getZipMarket} from './commercial-market.mjs';","getCommercialProviders,getZipMarket,getStateMarket} from './commercial-market.mjs';");
source=edit(source,"listSupplementalExpansionPaths,getSupplementalExpansionFamily} from './supplemental-local.mjs';","listSupplementalExpansionPaths,getSupplementalExpansionFamily,expansionStateDirectory} from './supplemental-local.mjs';");
// Keep the original inventory, ledger and redirect checksum checks exactly as supplied.
// Only after those checks, explicitly register the additional evidence-backed shopping routes.
source=edit(source,'export function listLegacySeoDispositions(){return legacyRows;}',[
'const reviewedLegacyRows=legacyRows.slice();',
'const supplementalCheapStates=[];',
'for(const {state,path:parent} of expansionStateDirectory()){',
' const p="/cheap-internet/"+state.toLowerCase();',
' if(decisions.has(p)){if(decisions.get(p).family!=="cheap-state"||decisions.get(p).decision!=="INDEX")throw Error("Cheap-state publication collision "+p);continue;}',
' const market=getStateMarket(state);',
' if(!/^[A-Z]{2}$/.test(state)||!market||market.state!==state||!market.zips.length||decisions.get(parent)?.decision!=="INDEX"||redirectSources.has(p))throw Error("Unverified supplemental cheap-state route "+p);',
' utility(p,"cheap-state","SUPPLEMENTAL_STATE_SHOPPING_GUIDE");',
' supplementalCheapStates.push(p);',
' const i=legacyRows.findIndex(r=>r.path===p);',
' if(i>=0){if(legacyRows[i].action==="EXACT_REDIRECT"||legacyRows[i].action==="RETAIN_INDEXABLE")throw Error("Reviewed historical route collision "+p);legacyRows[i]={...legacyRows[i],action:"RETAIN_SHOPPING_OR_REVIEW",reason:decisions.get(p).reason,destination:null};}',
'}',
'if(supplementalCheapStates.length!==7||!supplementalCheapStates.includes("/cheap-internet/ak")||!supplementalCheapStates.includes("/cheap-internet/hi")||listRenderablePaths().length!==56645||listIndexablePaths().length!==48731)throw Error("Unexpected supplemental cheap-state publication delta: "+JSON.stringify(supplementalCheapStates));',
'export function listSupplementalCheapStatePaths(){return [...supplementalCheapStates].sort();}',
'export function listReviewedLegacySeoDispositions(){return reviewedLegacyRows.slice();}',
'export function listLegacySeoDispositions(){return legacyRows;}'
].join('\n'));
fs.writeFileSync(file,source);
// Explicitly account for the seven retained shopper routes in the existing regression tests.
for(const name of ['geographic-final-target-seo','geographic-recovery-expansion','geographic-recovery-neighborhood','geographic-recovery-directory','seo-publication']){
 const p='tests/'+name+'.test.mjs';let s=fs.readFileSync(p,'utf8');
 s=edit(s,'assert.equal(listRenderablePaths().length,56638)','assert.equal(listRenderablePaths().length,56645)');
 if(name==='seo-publication'){
  s=edit(s,'assert.equal(createHash(\'sha256\').update(JSON.stringify(rows)).digest(\'hex\'),','assert.equal(createHash(\'sha256\').update(JSON.stringify(listReviewedLegacySeoDispositions())).digest(\'hex\'),');
  s=edit(s,'import {validatePage} from','import {listReviewedLegacySeoDispositions,listSupplementalCheapStatePaths} from \'../src/lib/seo-publication.mjs\';\nimport {validatePage} from');
  s+='\ntest("supplemental cheap-state pages reconcile exactly and do not change reviewed indexing or unrelated historical decisions",()=>{const paths=listSupplementalCheapStatePaths(),changed=new Set(paths),before=new Map(listReviewedLegacySeoDispositions().map(r=>[r.path,r])),after=listLegacySeoDispositions();assert.equal(paths.length,7);assert.equal(after.length,before.size);for(const p of paths){assert.equal(getSeoDisposition(p).decision,"NOINDEX_FOLLOW");assert.ok(listRenderablePaths().includes(p));assert.ok(!listIndexablePaths().includes(p));}for(const row of after){const old=before.get(row.path);if(changed.has(row.path)){assert.equal(row.action,"RETAIN_SHOPPING_OR_REVIEW");assert.equal(row.destination,null);assert.equal(row.reason,"SUPPLEMENTAL_STATE_SHOPPING_GUIDE");}else assert.deepEqual(row,old);}});\n';
 }
 fs.writeFileSync(p,s);
}
// Ensure the restored MetroNet brand family has a sitemap bucket, if not already defined.
const sitemap='scripts/generate-sitemap.mjs';
let s=fs.readFileSync(sitemap,'utf8');
if(!/['"]provider-legacy-brand['"]\s*:/.test(s))s=edit(s,"'historical-provider':'providers'","'historical-provider':'providers','provider-legacy-brand':'providers'");
fs.writeFileSync(sitemap,s);
console.log('Registered supplemental state shopping pages without changing the reviewed index or redirect inventory.');
JS
node ../corrections/geographic-recovery/fix-provider-city-astro.mjs
# Repair the expanded state-directory / original-template market mismatch without removing routes.
node --input-type=module - <<'JS'
import fs from 'node:fs';
const file='src/pages/cheap-internet/[state].astro';
let source=fs.readFileSync(file,'utf8');
const edits=[
  [
    "import {stateDirectory,marketContext} from '@lib/market-context.mjs';",
    "import {stateDirectory} from '@lib/market-context.mjs';\nimport {getStateMarket} from '@lib/commercial-market.mjs';"
  ],
  [
    "const ctx=marketContext(path);if(!ctx)throw Error('Missing state market');",
    "// The directory includes supplemental states without original template routes.\nconst market=getStateMarket(stateAbbr);\nif(!market||market.state!==stateAbbr)throw Error('Missing state market for '+stateAbbr+' ('+path+')');"
  ],
  [
    "const stateProviders=ctx.m.providers.map(toOriginalProvider)",
    "const stateProviders=market.providers.map(toOriginalProvider)"
  ],
  [
    "marketProviders={ctx.m.providers}",
    "marketProviders={market.providers}"
  ],
  [
    "Compare {cheapPlans.length} listed plans at $55/month or less from providers reporting service in {stateName}.",
    "{cheapPlans.length ? `Compare ${cheapPlans.length} listed plans at $55/month or less from providers reporting service in ${stateName}.` : `Check your ZIP for affordable internet options in ${stateName}. No wired partner plan at $55/month or less is listed in our state data.`}"
  ],
  [
    "<p class=\"text-secondary\">Affordable plans available in {stateName}, sorted by price.</p>",
    "<p class=\"text-secondary\">{cheapPlans.length ? `Listed affordable plans in ${stateName}, sorted by price. Confirm eligibility at your address.` : 'No qualifying wired partner plans are listed here. Compare other connection options using your ZIP.'} <a href={path}>Compare internet providers in {stateName}</a>.</p>"
  ]
];
for(const [from,to] of edits){
  if(source.split(from).length!==2) throw Error('Unexpected cheap-state template source: '+from);
  source=source.replace(from,to);
}
if(source.includes('ctx.m.providers')) throw Error('Unpatched cheap-state market reference');
fs.writeFileSync(file,source);
console.log('Repaired cheap-state market lookup; original state URL inventory retained.');
JS
npm ci --no-audit --no-fund
npm run prebuild
# Validate full publication planning before spending time generating tens of thousands of pages.
node --input-type=module - <<'JS'
import assert from 'node:assert/strict';
import {stateDirectory} from './src/lib/market-context.mjs';
import {canonicalFor,getSeoDisposition,listRenderablePaths,listIndexablePaths,listSupplementalCheapStatePaths,listProposedRedirects,listUnresolvedPositivePaths} from './src/lib/seo-publication.mjs';
import {planSitemapParts,validatePage,planNetlifyRedirects} from './scripts/generate-sitemap.mjs';
const rendered=new Set(listRenderablePaths()), indexed=listIndexablePaths(), routes=stateDirectory().map(s=>'/cheap-internet/'+s.state.toLowerCase());
const registeredCheap=[...rendered].filter(p=>/^\/cheap-internet\/[a-z]{2}$/.test(p));
assert.deepEqual([...routes].sort(),registeredCheap.sort(),'Cheap-state render/registry parity');
const extra=listSupplementalCheapStatePaths();
assert.equal(extra.length,7);
for(const p of routes){
 const d=getSeoDisposition(p);
 assert.ok(['INDEX','NOINDEX_FOLLOW'].includes(d?.decision),p);
 for(const authorized of [true,false]){
  const robots=authorized?(d.decision==='INDEX'?'index, follow':'noindex, follow'):'noindex, nofollow';
  const html='<head><title>State guide</title><meta name="description" content="Guide"><link rel="canonical" href="'+canonicalFor(p)+'"><meta name="robots" content="'+robots+'"></head>';
  assert.deepEqual(validatePage(p,html,authorized),[],p);
 }
}
assert.equal(rendered.size,56645);
assert.equal(indexed.length,48731);
assert.equal(planSitemapParts(indexed).reduce((n,p)=>n+p.urls.length,0),indexed.length);
assert.equal(listProposedRedirects().length,356);
assert.equal(planNetlifyRedirects(true).length,356);
assert.equal(listUnresolvedPositivePaths().length,0);
console.log('Publication preflight passed. Seven restored cheap-state routes: '+extra.join(', '));
JS
# Check every expanded state against the actual commercial state inventory before SSG.
node --input-type=module - <<'JS'
import assert from 'node:assert/strict';
import {stateDirectory} from './src/lib/market-context.mjs';
import {getStateMarket} from './src/lib/commercial-market.mjs';
import {getTemplateMarket} from './src/lib/template-market.mjs';
const states=stateDirectory();
assert(states.length>0,'Empty state directory');
assert.equal(new Set(states.map(x=>x.state)).size,states.length,'Duplicate state paths');
const recovered=[];
for(const {state,path} of states){
  assert.match(state,/^[A-Z]{2}$/);
  const market=getStateMarket(state);
  assert(market&&market.state===state&&market.zips.length>0&&Array.isArray(market.providers),'Invalid commercial state market: '+state+' '+path);
  const original=getTemplateMarket(path);
  if(!original) recovered.push(state);
  else assert.deepEqual(market.providers,original.providers,'Original provider data changed for '+state);
}
console.log('Validated '+states.length+' cheap-state market routes. Supplemental directory states without original templates: '+recovered.join(', '));
JS
printf '%s  %s\n' '125ec45c73e8469f3397bf310c38a96d13179bcf276115eab7cdc9136168a9b9' '../corrections/geographic-recovery/verify-phase4-shopping.mjs' | sha256sum -c -
cp ../corrections/geographic-recovery/verify-phase4-shopping.mjs scripts/verify-phase4-shopping.mjs
node scripts/verify-phase4-shopping.mjs
node --test tests/corrections.test.mjs tests/geographic-recovery-content.test.mjs tests/geographic-recovery-expansion.test.mjs tests/geographic-recovery-neighborhood.test.mjs tests/geographic-recovery-directory.test.mjs tests/geographic-final-target-seo.test.mjs tests/final-pricing-metadata.test.mjs tests/seo-publication.test.mjs tests/geographic-independent-zip-closeout.test.mjs tests/geographic-supplemental-zip-closeout.test.mjs tests/phase5f-address-continuity.test.mjs tests/phase5f-shopping-continuity.test.mjs tests/provider-city-sales.test.mjs tests/starlink-direct-handoff.test.mjs tests/provider-city-branding.test.mjs tests/provider-city-content.test.mjs
npm run build --ignore-scripts
# Require actual HTML output for every cheap-state page, not merely passing source tests.
node --input-type=module - <<'JS'
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {stateDirectory} from './src/lib/market-context.mjs';
const states=stateDirectory();
for(const {state} of states){
  const slug=state.toLowerCase(), file='dist/cheap-internet/'+slug+'/index.html';
  assert(fs.existsSync(file)&&fs.statSync(file).size>0,'Missing rendered state page: '+file);
}
console.log('Verified rendered HTML for all '+states.length+' cheap-state pages.');
JS
npm run postbuild
