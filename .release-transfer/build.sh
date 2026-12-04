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

# Refine exact ZIP shopping order and the shared network report presentation.
node --input-type=module - <<'ZIP_PRESENTATION'
import fs from 'node:fs';
import assert from 'node:assert/strict';
const edits=[];
function edit(path,changes){let s=fs.readFileSync(path,'utf8');for(const [from,to] of changes){assert.equal(s.split(from).length,2,'Unexpected source anchor: '+path+' '+from);s=s.replace(from,to);}edits.push([path,s]);}
edit('src/lib/commercial-market.mjs',[
 ["providers:cards(zips,state)","providers:rankExactZipCards(cards(zips,state),zips)"],
 ["function market(name,state,zips)",[
  "let rankingEvidence;",
  "function rankExactZipCards(rows,zips){",
  " const unique=[...new Set(zips)];if(unique.length!==1)return rows;",
  " rankingEvidence??=JSON.parse(readFileSync(resolve(process.cwd(),'src/data/research/provider-zip-research.json'),'utf8'));",
  " const zip=unique[0];",
  " const result=rows.map(p=>{const coverage={};for(const t of p.technologies){const n=rankingEvidence[p.slug]?.[zip]?.[t];if(n&&Number.isInteger(n[2])&&Number.isInteger(n[3])&&n[3]>0&&n[2]>=0&&n[2]<=n[3])coverage[t]=[n[2],n[3]];}return {...p,reportedCoverage:coverage};});",
  " const score=p=>Math.max(-1,...Object.values(p.reportedCoverage).map(([n,d])=>n/d));",
  " return result.sort((a,b)=>score(b)-score(a));",
  "}",
  "function market(name,state,zips)"
 ].join('\n')]
]);
edit('scripts/compile-static-lookup.mjs',[["p.startingPriceScope];","p.startingPriceScope,p.reportedCoverage??{}];"]]);
edit('src/lib/client/static-market.mjs',[
 ["offers=[],priceScope])=>","offers=[],priceScope,reportedCoverage])=>"],
 ["price,terms,priceScope,offers:offers.map","price,terms,priceScope,reportedCoverage,offers:offers.map"],
 ["export function sortMarketOffers(rows,sort='recommended',filter='all'){",[
  "function coveragePoint(p,filter='all'){",
  " const values=Object.entries(p.reportedCoverage||{}).filter(([t,v])=>(filter!=='fiber'&&filter!=='cable'||t===filter)&&Array.isArray(v)&&v[1]>0&&v[0]>=0&&v[0]<=v[1]);",
  " values.sort((a,b)=>b[1][0]/b[1][1]-a[1][0]/a[1][1]);return values[0]??null;",
  "}",
  "const coverageScore=(p,filter)=>{const point=coveragePoint(p,filter);return point?point[1][0]/point[1][1]:-1;};",
  "export function sortMarketOffers(rows,sort='recommended',filter='all'){"
 ].join('\n')],
 ["if(sort==='price')available.sort", "if(sort==='recommended'&&available.some(p=>p.reportedCoverage!==undefined))available.sort((a,b)=>coverageScore(b,filter)-coverageScore(a,filter));\n if(sort==='price')available.sort"],
 ["info.append(guide,make('p',p.technologies.join(' / ')));",[
  "info.append(guide,make('p',p.technologies.join(' / ')));",
  " const point=coveragePoint(p);if(point){const [technology,[n,d]]=point;const pct=100*n/d;const display=pct>0&&pct<0.01?'<0.01':pct.toLocaleString('en-US',{maximumFractionDigits:2});const badge=make('p','','ps-reported-coverage');badge.textContent='Reported '+(technology==='fiber'?'fiber':'cable')+' reach: '+display+'%'+(pct<1?' · Very limited footprint':'');badge.title=n.toLocaleString('en-US')+' of '+d.toLocaleString('en-US')+' source locations; December 2025 FCC reports, not address qualification.';info.append(badge);}"
 ].join('\n')],
 ["['recommended','Recommended']","['recommended','Recommended (local coverage)']"]
]);
const css='src/styles/marketplace-redesign.css';
const styles=[
'',
'/* Readable local FCC research and coverage-driven offer labels. Scoped to the shared ZIP report. */',
'body#i4a-marketplace #ps-results .ps-reported-coverage{display:block!important;color:#46576d!important;font-size:.76rem!important;font-weight:600!important;line-height:1.4!important;margin:5px 0 0!important;white-space:normal!important;overflow-wrap:anywhere}',
'body#i4a-marketplace main .zip-detailed-research{display:block!important;min-width:0!important;max-width:100%!important;box-sizing:border-box!important;margin:16px 0!important;padding:clamp(12px,2.5vw,24px)!important;background:#fff!important;color:#26364b!important;border:1px solid #cfd9e5!important;border-radius:10px!important;box-shadow:none!important;overflow:hidden!important}',
'body#i4a-marketplace main .zip-detailed-research :is(h2,h3,h4,h5,summary){color:#17283b!important;background:transparent!important;line-height:1.35!important;font-weight:700!important}',
'body#i4a-marketplace main .zip-detailed-research>summary{cursor:pointer!important;padding:4px 0!important;font-size:1.1rem!important;min-height:40px!important}',
'body#i4a-marketplace main .zip-detailed-research :is(p,li,dt,dd,small,span){color:#33465c!important;line-height:1.65!important;font-size:.88rem!important;overflow-wrap:anywhere!important}',
'body#i4a-marketplace main .zip-detailed-research h4{margin:24px 0 10px!important;font-size:1rem!important}',
'body#i4a-marketplace main .zip-detailed-research p{margin:10px 0!important}',
'body#i4a-marketplace main .zip-detailed-research :is(ul,ol){display:block!important;list-style:none!important;padding:0!important;margin:8px 0 16px!important}',
'body#i4a-marketplace main .zip-detailed-research li{display:block!important;background:#f6f8fb!important;border:1px solid #e0e7ef!important;border-radius:6px!important;padding:10px 12px!important;margin:6px 0!important}',
'body#i4a-marketplace main .zip-detailed-research table{display:block!important;width:100%!important;max-width:100%!important;overflow-x:auto!important;overscroll-behavior-inline:contain;border-collapse:collapse!important;margin:12px 0 20px!important;background:white!important;color:#26364b!important;font-size:.85rem!important;text-align:left!important}',
'body#i4a-marketplace main .zip-detailed-research :is(th,td){padding:10px 12px!important;border-bottom:1px solid #dce4ee!important;line-height:1.4!important;text-align:left!important;vertical-align:top!important;white-space:normal!important;min-width:95px!important;color:#26364b!important;background:white!important}',
'body#i4a-marketplace main .zip-detailed-research th{font-weight:700!important;background:#e9eff7!important;color:#17283b!important}',
'body#i4a-marketplace main .zip-detailed-research tbody tr:nth-child(even) td{background:#f6f8fb!important}',
'body#i4a-marketplace main .zip-detailed-research details{margin:14px 0!important;padding:10px!important;background:#f7f9fc!important;color:#26364b!important;border:1px solid #dce4ee!important;border-radius:6px!important}',
'body#i4a-marketplace main .zip-detailed-research a{color:#194fc5!important;text-decoration:underline!important}',
'@media(max-width:600px){body#i4a-marketplace main .zip-detailed-research{padding:12px!important}body#i4a-marketplace main .zip-detailed-research :is(th,td){padding:8px!important;font-size:.78rem!important;min-width:82px!important}body#i4a-marketplace main .zip-detailed-research :is(p,li){font-size:.84rem!important}body#i4a-marketplace #ps-results .ps-reported-coverage{font-size:.72rem!important}}',
''
].join('\n');
edits.push([css,fs.readFileSync(css,'utf8')+styles]);
for(const [file,s] of edits)fs.writeFileSync(file,s);
console.log('Applied coverage-first exact ZIP presentation and shared local research styles; no routes, offers, or partner memberships removed.');
ZIP_PRESENTATION
node --input-type=module - <<'ZIP_RANKING_CHECK'
import assert from 'node:assert/strict';
import {getZipMarket,listZipCodes} from './src/lib/commercial-market.mjs';
import {sortMarketOffers} from './src/lib/client/static-market.mjs';
const score=p=>Math.max(-1,...Object.values(p.reportedCoverage||{}).map(([n,d])=>n/d));
let assignments=0;
for(const z of listZipCodes()){const m=getZipMarket(z);assignments+=m.providers.length;for(let i=0;i<m.providers.length;i++){assert.ok(score(m.providers[i])>=0,z+' missing provider coverage');if(i)assert.ok(score(m.providers[i-1])>=score(m.providers[i]),z+' coverage order');}}
assert.equal(listZipCodes().length,41209);
assert.equal(assignments,26283);
const c=getZipMarket('45202');
assert.deepEqual(c.providers.map(p=>p.slug),['spectrum','brightspeed','xfinity']);
assert.deepEqual(c.providers[0].reportedCoverage.cable,[2732,2788]);
assert.deepEqual(c.providers[1].reportedCoverage.fiber,[1,2788]);
assert.deepEqual(c.providers[2].reportedCoverage.fiber,[1,2788]);
const cards=c.providers.map(p=>({...p,price:p.startingPrice}));
assert.equal(sortMarketOffers(cards,'recommended','all')[0].slug,'spectrum');
assert.equal(sortMarketOffers(cards,'recommended','fiber')[0].slug,'spectrum');
assert.equal(sortMarketOffers(cards,'recommended','cable')[0].slug,'spectrum');
console.log('Coverage ranking regression passed for 41209 ZIP records and 26283 preserved wired assignments.');
ZIP_RANKING_CHECK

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

node --input-type=module - <<'FINAL_COVERAGE'
import fs from 'node:fs';
import assert from 'node:assert/strict';
const staged=[];
function edit(file,changes){let s=fs.readFileSync(file,'utf8');for(const [from,to] of changes){assert.equal(s.split(from).length,2,'Unexpected source anchor: '+file+' '+from);s=s.replace(from,to);}staged.push([file,s]);}
edit('scripts/compile-static-lookup.mjs',[
 ["const shards=new Map(), names=new Map();","const shards=new Map(), names=new Map();\nconst supplementalCoverageEvidence=JSON.parse(readFileSync(new URL('../src/data/research/provider-zip-research.json',import.meta.url),'utf8'));\nconst supplementalCoverageKeys=[['att-air',1,'fixed_wireless'],['starlink',2,'satellite'],['tmobile-5g',8,'fixed_wireless']];\nfunction supplementalCoverage(zip,mask){const out={};for(const [slug,bit,tech] of supplementalCoverageKeys){if(!(mask&bit))continue;const n=supplementalCoverageEvidence[slug]?.[zip]?.[tech];if(n&&Number.isInteger(n[2])&&Number.isInteger(n[3])&&n[3]>0&&n[2]>=0&&n[2]<=n[3])out[slug]={[tech]:[n[2],n[3]]};}return out;}"],
 ["getSupplementalMask(zip)];shards.set","getSupplementalMask(zip),supplementalCoverage(zip,getSupplementalMask(zip))];shards.set"],
 ["[name,state,offers,wirelessMask]]","[name,state,offers,wirelessMask,wirelessCoverage]]"],
 ["compact[zip]=[name,state,id,wirelessMask];","compact[zip]=[name,state,id,wirelessMask,wirelessCoverage];"]
]);
edit('src/lib/client/static-market.mjs',[
 ["wirelessOptions:supplementalLookupOptions(row[3]||0),","wirelessOptions:supplementalLookupOptions(row[3]||0).map(p=>({...p,reportedCoverage:row[4]?.[p.slug]??{}})),"],
 ["(filter!=='fiber'&&filter!=='cable'||t===filter)","(filter==='all'||t===filter||(['5g','wireless'].includes(filter)&&t==='fixed_wireless'))"],
 ["const point=coveragePoint(p);if(point)","const point=coveragePoint(p,coverageFilter);if(point)"],
 ["available.some(p=>p.reportedCoverage!==undefined)","available.some(p=>marketTechnology(p).some(t=>t==='fiber'||t==='cable')&&p.reportedCoverage!==undefined)"],
 ["function offerRow(p,zip,{planFirst=false,initialOpen=false}={})","function offerRow(p,zip,{planFirst=false,initialOpen=false,coverageFilter='all'}={})"],
 ["'Reported '+(technology==='fiber'?'fiber':'cable')+' reach: '+display+'%'+(pct<1?' · Very limited footprint':'')","' · Coverage: '+display+'%'"],
 ["make('p','','ps-reported-coverage')","make('span','','ps-coverage-inline')"],
 ["badge.title=n.toLocaleString('en-US')","badge.title=technology+' · '+n.toLocaleString('en-US')"],
 ["info.append(badge);","info.lastElementChild.append(badge);"],
 ["{planFirst:!showLocationHeading,initialOpen:!showLocationHeading&&count===shown.length&&index===0}","{planFirst:!showLocationHeading,initialOpen:!showLocationHeading&&count===shown.length&&index===0,coverageFilter:filter}"]
]);
const style='src/styles/marketplace-redesign.css';
const css=fs.readFileSync(style,'utf8');assert(!css.includes('Approved inline ZIP coverage'));
staged.push([style,css+'\n/* Approved inline ZIP coverage: existing connection-type line, no new grid row. */\n.ps-coverage-inline{font:inherit;font-weight:600;color:inherit;white-space:nowrap}\n@media(max-width:600px){.ps-info p:has(.ps-coverage-inline){font-size:10px!important;letter-spacing:-.15px;white-space:nowrap!important}.ps-coverage-inline{font-size:10px!important;letter-spacing:-.15px;white-space:nowrap!important}}\n@media(max-width:359px){.ps-info p:has(.ps-coverage-inline){white-space:normal!important}}\n']);
for(const [file,s] of staged)fs.writeFileSync(file,s);
console.log('Applied approved inline coverage labels; preserved all provider and plan memberships.');
FINAL_COVERAGE

node --input-type=module - <<'FINAL_MOBILE'
import fs from 'node:fs';
import assert from 'node:assert/strict';
const city='src/pages/internet-providers/[city].astro';
let s=fs.readFileSync(city,'utf8');
function labelTable(width,labels){const key='style="min-width:'+width+'px;"';assert.equal(s.split(key).length,2,'Missing table '+width);const a=s.indexOf(key),b=s.indexOf('</table>',a);assert(b>a);let i=0;const seg=s.slice(a,b).replace(/<td(?=\s|>)/g,()=>'<td data-label="'+labels[i++]+'"');assert.equal(i,labels.length);s=s.slice(0,a)+seg+s.slice(b);}
labelTable(750,['Provider','Technology','Starting price','Contract','Plan features','Offer conditions']);
labelTable(500,['ZIP code','Reported providers','Partner count','Fiber','Options']);
const mark=source=>source.replace(/class="compare-table( conversion-comparison-table)?"/g,(_,c='')=>'class="compare-table'+c+' i4a-mobile-data"');
const changes=[[city,mark(s)]];
for(const f of ['src/components/GeographicMarketComparison.astro','src/components/GeographicMarketGuide.astro','src/components/FinGeographicMatchup.astro']){
 const old=fs.readFileSync(f,'utf8');let next=mark(old);assert.notEqual(old,next,f);
 if(f.includes('FinGeographicMatchup'))next=next.replaceAll('<th scope="row">','<th scope="row" data-label="ZIP area">').replaceAll('types.map(t=><td>','types.map(t=><td data-label={technologyName(t)}>');
 changes.push([f,next]);
}
const legacy='src/pages/[...legacy].astro';const l=fs.readFileSync(legacy,'utf8');assert(l.includes('class="compare-table"'));changes.push([legacy,mark(l)]);
const css='src/styles/marketplace-redesign.css';let style=fs.readFileSync(css,'utf8');assert(!style.includes('Mobile research/readability only'));
style+="\n/* Mobile research/readability only — never target featured offer cards. */\n@media (max-width: 760px) {\n  body#i4a-marketplace main :is(.local-landing,.geo-intelligence,.fin-matchup,.area-report,.cmap-outer,.zip-detailed-research) {min-width:0!important;max-width:100%!important;box-sizing:border-box!important}\n  body#i4a-marketplace main .i4a-mobile-data {display:block!important;width:100%!important;min-width:0!important;max-width:100%!important;overflow:visible!important;white-space:normal!important;border:0!important;background:transparent!important}\n  body#i4a-marketplace main .i4a-mobile-data thead {position:absolute!important;width:1px!important;height:1px!important;padding:0!important;overflow:hidden!important;clip-path:inset(50%)!important;white-space:nowrap!important}\n  body#i4a-marketplace main .i4a-mobile-data tbody {display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:10px!important;width:100%!important}\n  body#i4a-marketplace main .i4a-mobile-data tbody tr {display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:0!important;border:1px solid #cbd5e1!important;border-radius:9px!important;padding:6px 10px!important;background:#fff!important;min-width:0!important}\n  body#i4a-marketplace main .i4a-mobile-data tbody tr:nth-child(n) :is(td,th) {display:block!important;min-width:0!important;max-width:100%!important;white-space:normal!important;overflow-wrap:anywhere!important;word-break:normal!important;padding:8px 5px!important;font-size:13px!important;line-height:1.45!important;text-align:left!important;background:#fff!important;color:#24364b!important;border:0!important;font-variant-numeric:tabular-nums}\n  body#i4a-marketplace main .i4a-mobile-data tbody :is(td,th)[data-label]::before {content:attr(data-label)!important;display:block!important;font-size:11px!important;font-weight:650!important;color:#52647b!important;line-height:1.3!important;margin-bottom:3px!important}\n  body#i4a-marketplace main .i4a-mobile-data tbody :is(td,th):is(:first-child,[data-label=\"Provider\"],[data-label=\"Plan\"],[data-label=\"Conditions\"],[data-label=\"Offer conditions\"],[data-label=\"Plan features\"],[data-label=\"Reported providers\"],[data-label=\"Providers\"],[data-label=\"Action\"],[data-label=\"Options\"]) {grid-column:1/-1!important}\n  body#i4a-marketplace main .i4a-mobile-data tbody :is(td,th) :is(p,small,span) {white-space:normal!important;overflow-wrap:anywhere!important;color:#33465c!important}\n  body#i4a-marketplace main .i4a-mobile-data tbody :is(td,th) a:not(.btn) {color:#194fc5!important;text-decoration:underline!important}\n  body#i4a-marketplace main .i4a-mobile-data tbody th[scope=\"row\"] {border-bottom:1px solid #dce4ee!important}\n  body#i4a-marketplace main .area-report .report-bars {display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:14px!important;min-width:0!important}\n  body#i4a-marketplace main .area-report .bar-label {display:flex!important;flex-wrap:wrap!important;gap:4px 10px!important;justify-content:space-between!important;color:#24364b!important}\n  body#i4a-marketplace main .area-report .bar-label span {color:#475569!important;font-size:12px!important}\n  body#i4a-marketplace main .area-report .bar-track {display:block!important;width:100%!important;height:12px!important;background:#e2e8f0!important;overflow:hidden!important;border-radius:99px!important}\n  body#i4a-marketplace main .area-report .bar-track>span {display:block!important;height:100%!important;background:#28577d!important;border-radius:99px!important}\n  body#i4a-marketplace main .cmap-outer .cmap-controls {display:flex!important;flex-wrap:wrap!important;gap:8px!important;min-width:0!important}\n  body#i4a-marketplace main .cmap-outer .cmap-controls label {flex:1 1 120px;min-width:0!important;max-width:100%!important}\n  body#i4a-marketplace main .cmap-outer .cmap-controls select {width:100%!important;max-width:100%!important;min-width:0!important}\n  body#i4a-marketplace main .cmap-outer .cmap-map-wrap:not([hidden]) {display:block!important;width:100%!important;min-width:0!important;max-width:100%!important;max-height:none!important;overflow:visible!important;background:#101927!important}\n  body#i4a-marketplace main .cmap-outer .cmap-image {display:block!important;width:100%!important;max-width:100%!important;height:auto!important;object-fit:contain!important}\n  body#i4a-marketplace main .cmap-outer .cmap-legend {background:#101927!important;color:#f8fafc!important;white-space:normal!important}\n  body#i4a-marketplace main .cmap-outer .cmap-legend span {color:#f8fafc!important}\n  body#i4a-marketplace main .zip-detailed-research :is(h2,h3,h4,h5,summary) {color:#17283b!important;-webkit-text-fill-color:#17283b!important}\n  body#i4a-marketplace main .zip-detailed-research :is(p,li,td,th,small,span) {white-space:normal!important;overflow-wrap:anywhere!important}\n  body#i4a-marketplace main .zip-detailed-research table {overflow-x:auto!important;max-width:100%!important;min-width:0!important}\n  body#i4a-marketplace main .fin-matchup .matchup-scroll {width:100%!important;min-width:0!important;max-width:100%!important}\n}\n";

changes.push([css,style]);for(const [file,contents] of changes)fs.writeFileSync(file,contents);
console.log('Applied mobile-only research corrections.');
FINAL_MOBILE

node --input-type=module - <<'FINAL_ROUTES'
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const overlay={"guides":{"/internet-providers/bowling-green-sc":{"family":"city","name":"Bowling Green","state":"SC","zips":["29703"],"missingPostal":[]},"/internet-providers/jones-mill-ar":{"family":"city","name":"Jones Mill","state":"AR","zips":["72105"],"missingPostal":[]},"/internet-providers/dracut-ma":{"family":"city","name":"Dracut","state":"MA","zips":["01826"],"missingPostal":[]},"/internet-providers/ms/southaven":{"family":"neighborhood","name":"Southaven","state":"MS","zips":["38637"],"missingPostal":[]},"/internet-providers/charlotte-vt":{"family":"city","name":"Charlotte","state":"VT","zips":["05445"],"missingPostal":[]},"/internet-providers/park-city-mt":{"family":"city","name":"Park City","state":"MT","zips":["59063"],"missingPostal":[]},"/internet-providers/cablevision-la":{"family":"city","name":"Cablevision","state":"LA","zips":["70883"],"missingPostal":[]},"/internet-providers/shrewsbury-ma":{"family":"city","name":"Shrewsbury","state":"MA","zips":["01545","01546"],"missingPostal":[]},"/internet-providers/butte-mt":{"family":"city","name":"Butte","state":"MT","zips":["59701","59702","59703","59707","59750"],"missingPostal":[]},"/internet-providers/hyner-pa":{"family":"city","name":"Hyner","state":"PA","zips":["17738"],"missingPostal":[]},"/internet-providers/wa/key-center":{"family":"neighborhood","name":"Key Center","state":"WA","zips":["98329","98349","98394"],"missingPostal":[]},"/internet-providers/clifton-park-ny":{"family":"city","name":"Clifton Park","state":"NY","zips":["12065"],"missingPostal":[]},"/internet-providers/cheshire-ct":{"family":"city","name":"Cheshire","state":"CT","zips":["06408","06410","06411"],"missingPostal":[]},"/internet-providers/mc-neil-tx":{"family":"city","name":"Mc Neil","state":"TX","zips":["78651"],"missingPostal":[]},"/internet-providers/hi/waialae-nui-ridge-ainakoa":{"family":"neighborhood","name":"Waialae Nui Ridge-Ainakoa","state":"HI","zips":["96821","96824"],"missingPostal":[]},"/internet-providers/tilton-nh":{"family":"city","name":"Tilton","state":"NH","zips":["03276","03298","03299"],"missingPostal":[]},"/internet-providers/connelly-ny":{"family":"city","name":"Connelly","state":"NY","zips":["12417"],"missingPostal":[]},"/internet-providers/indian-orchard-ma":{"family":"city","name":"Indian Orchard","state":"MA","zips":["01151"],"missingPostal":[]},"/internet-providers/habersham-ga":{"family":"city","name":"Habersham","state":"GA","zips":["30544"],"missingPostal":[]},"/internet-providers/toast-nc":{"family":"city","name":"Toast","state":"NC","zips":["27049"],"missingPostal":[]},"/internet-providers/hi/kapolei":{"family":"neighborhood","name":"Kapolei","state":"HI","zips":["96706"],"missingPostal":[]},"/internet-providers/bureau-business-practice-ct":{"family":"city","name":"Bureau Business Practice","state":"CT","zips":["06386"],"missingPostal":[]},"/internet-providers/new-hartford-ct":{"family":"city","name":"New Hartford","state":"CT","zips":["06057"],"missingPostal":[]},"/internet-providers/carson-city-nv":{"family":"city","name":"Carson City","state":"NV","zips":["89701","89702","89703","89705","89706","89711","89712","89713","89714","89721"],"missingPostal":[]},"/internet-providers/longs-sc":{"family":"city","name":"Longs","state":"SC","zips":["29568"],"missingPostal":[]},"/internet-providers/north-houston-tx":{"family":"city","name":"North Houston","state":"TX","zips":["77315"],"missingPostal":[]},"/internet-providers/ca/lido-isle":{"family":"neighborhood","name":"Lido Isle","state":"CA","zips":["92625","92661","92662"],"missingPostal":[]},"/internet-providers/plainville-ct":{"family":"city","name":"Plainville","state":"CT","zips":["06062"],"missingPostal":[]},"/internet-providers/hi/east-honolulu":{"family":"neighborhood","name":"East Honolulu","state":"HI","zips":["96795"],"missingPostal":[]},"/internet-providers/enfield-ct":{"family":"city","name":"Enfield","state":"CT","zips":["06082","06083"],"missingPostal":[]},"/internet-providers/farmington-ct":{"family":"city","name":"Farmington","state":"CT","zips":["06030","06032","06034"],"missingPostal":[]},"/internet-providers/fl/eglin-air-force-base":{"family":"neighborhood","name":"Eglin Air Force Base","state":"FL","zips":["32579"],"missingPostal":[]},"/internet-providers/city-of-industry-ca":{"family":"city","name":"City Of Industry","state":"CA","zips":["91714","91715","91716"],"missingPostal":[]},"/internet-providers/westford-ma":{"family":"city","name":"Westford","state":"MA","zips":["01886"],"missingPostal":[]},"/internet-providers/fl/niceville":{"family":"neighborhood","name":"Niceville","state":"FL","zips":["32580"],"missingPostal":[]},"/internet-providers/kodiak-ak":{"family":"city","name":"Kodiak","state":"AK","zips":["99615","99619","99697"],"missingPostal":[]},"/internet-providers/bryce-canyon-ut":{"family":"city","name":"Bryce Canyon","state":"UT","zips":["84717"],"missingPostal":[]},"/internet-providers/sterling-ma":{"family":"city","name":"Sterling","state":"MA","zips":["01564"],"missingPostal":[]},"/internet-providers/freedom-wi":{"family":"city","name":"Freedom","state":"WI","zips":["54131"],"missingPostal":[]},"/internet-providers/clear-ak":{"family":"city","name":"Clear","state":"AK","zips":["99704"],"missingPostal":[]},"/internet-providers/braggs-ok":{"family":"city","name":"Braggs","state":"OK","zips":["74423","74439"],"missingPostal":[]},"/internet-providers/little-falls-nj":{"family":"city","name":"Little Falls","state":"NJ","zips":["07424"],"missingPostal":[]},"/internet-providers/sc/york":{"family":"neighborhood","name":"York","state":"SC","zips":["29731","29733","29734"],"missingPostal":[]},"/internet-providers/mi/grand-haven":{"family":"neighborhood","name":"Grand Haven","state":"MI","zips":["49409","49456"],"missingPostal":[]},"/internet-providers/angels-camp-ca":{"family":"city","name":"Angels Camp","state":"CA","zips":["95222"],"missingPostal":[]},"/internet-providers/pa/cranberry-township":{"family":"neighborhood","name":"Cranberry Township","state":"PA","zips":["15015","15086","15095","15096","16046","16066"],"missingPostal":[]},"/internet-providers/mc-lean-va":{"family":"city","name":"Mc Lean","state":"VA","zips":["22101","22102","22106","22107","22108","22109"],"missingPostal":[]},"/internet-providers/ny/bergen-beach":{"family":"neighborhood","name":"Bergen Beach","state":"NY","zips":["11234","11236"],"missingPostal":[]},"/internet-providers/winnebago-wi":{"family":"city","name":"Winnebago","state":"WI","zips":["54985"],"missingPostal":[]},"/internet-providers/swisher-ia":{"family":"city","name":"Swisher","state":"IA","zips":["52338"],"missingPostal":[]},"/internet-providers/essex-ny":{"family":"city","name":"Essex","state":"NY","zips":["12936"],"missingPostal":[]},"/internet-providers/indialantic-fl":{"family":"city","name":"Indialantic","state":"FL","zips":["32903"],"missingPostal":[]},"/internet-providers/ny/pelham-parkway-houses":{"family":"neighborhood","name":"Pelham Parkway Houses","state":"NY","zips":["10461","10462","10467","10469","10475"],"missingPostal":[]},"/internet-providers/tripler-army-medical-center-hi":{"family":"city","name":"Tripler Army Medical Center","state":"HI","zips":["96859"],"missingPostal":[]},"/internet-providers/la/cut-off":{"family":"neighborhood","name":"Cut Off","state":"LA","zips":["70373"],"missingPostal":[]},"/internet-providers/n-little-rock-ar":{"family":"city","name":"N Little Rock","state":"AR","zips":["72198"],"missingPostal":[]},"/internet-providers/rogers-ct":{"family":"city","name":"Rogers","state":"CT","zips":["06263"],"missingPostal":[]},"/internet-providers/east-boston-ma":{"family":"city","name":"East Boston","state":"MA","zips":["02228"],"missingPostal":[]},"/internet-providers/fairfax-va":{"family":"city","name":"Fairfax","state":"VA","zips":["22030","22031","22032","22033","22034","22035","22036","22037","22038"],"missingPostal":[]},"/internet-providers/billings-mt":{"family":"city","name":"Billings","state":"MT","zips":["59101","59102","59103","59104","59105","59106","59107","59108","59111","59112","59114","59115","59116","59117"],"missingPostal":[]},"/internet-providers/old-saybrook-ct":{"family":"city","name":"Old Saybrook","state":"CT","zips":["06475"],"missingPostal":[]},"/internet-providers/ma/boston":{"family":"neighborhood","name":"Boston","state":"MA","zips":["02207"],"missingPostal":[]},"/internet-providers/westbrook-ct":{"family":"city","name":"Westbrook","state":"CT","zips":["06498"],"missingPostal":[]},"/internet-providers/plainfield-ct":{"family":"city","name":"Plainfield","state":"CT","zips":["06374"],"missingPostal":[]},"/internet-providers/camp-lejeune-nc":{"family":"city","name":"Camp Lejeune","state":"NC","zips":["28542","28547"],"missingPostal":[]},"/internet-providers/scarborough-me":{"family":"city","name":"Scarborough","state":"ME","zips":["04070","04074"],"missingPostal":[]},"/internet-providers/pryor-ok":{"family":"city","name":"Pryor","state":"OK","zips":["74361","74362"],"missingPostal":[]},"/internet-providers/east-haddam-ct":{"family":"city","name":"East Haddam","state":"CT","zips":["06423"],"missingPostal":[]},"/internet-providers/edison-nj":{"family":"city","name":"Edison","state":"NJ","zips":["08817","08818","08820","08837","08899"],"missingPostal":[]},"/internet-providers/block-island-ri":{"family":"city","name":"Block Island","state":"RI","zips":["02807"],"missingPostal":[]},"/internet-providers/fe-warren-afb-wy":{"family":"city","name":"Fe Warren Afb","state":"WY","zips":["82005"],"missingPostal":[]},"/internet-providers/nationwide-fulfill-systems-md":{"family":"city","name":"Nationwide Fulfill Systems","state":"MD","zips":["21681","21684","21685","21686","21687"],"missingPostal":[]},"/internet-providers/hartwell-ga":{"family":"city","name":"Hartwell","state":"GA","zips":["30643"],"missingPostal":[]},"/internet-providers/berlin-ct":{"family":"city","name":"Berlin","state":"CT","zips":["06037"],"missingPostal":[]},"/internet-providers/il/new-lenox":{"family":"neighborhood","name":"New Lenox","state":"IL","zips":["60431"],"missingPostal":[]},"/internet-providers/ga/decatur":{"family":"neighborhood","name":"Decatur","state":"GA","zips":["30002","30079","30307","30317","30322","30329"],"missingPostal":[]},"/internet-providers/morenci-az":{"family":"city","name":"Morenci","state":"AZ","zips":["85540"],"missingPostal":[]},"/internet-providers/ca/salinas":{"family":"neighborhood","name":"Salinas","state":"CA","zips":["93962"],"missingPostal":[]},"/internet-providers/san-ysidro-ca":{"family":"city","name":"San Ysidro","state":"CA","zips":["92143","92173"],"missingPostal":[]},"/internet-providers/dingmans-ferry-pa":{"family":"city","name":"Dingmans Ferry","state":"PA","zips":["18328"],"missingPostal":[]},"/internet-providers/nw-natural-or":{"family":"city","name":"Nw Natural","state":"OR","zips":["97255"],"missingPostal":[]},"/internet-providers/fairfield-ct":{"family":"city","name":"Fairfield","state":"CT","zips":["06824","06825","06828"],"missingPostal":[]},"/internet-providers/va/midlothian":{"family":"neighborhood","name":"Midlothian","state":"VA","zips":["23236"],"missingPostal":[]},"/internet-providers/west-newton-ma":{"family":"city","name":"West Newton","state":"MA","zips":["02465"],"missingPostal":[]},"/internet-providers/scott-air-force-base-il":{"family":"city","name":"Scott Air Force Base","state":"IL","zips":["62225"],"missingPostal":[]},"/internet-providers/fl/pinellas-park":{"family":"neighborhood","name":"Pinellas Park","state":"FL","zips":["33702","33709","33714","33729","33731","33732","33734","33736","33737","33738","33740","33741","33742","33743","33747","33757","33758","33762","33766","33769","33777","33784","34697"],"missingPostal":[]},"/internet-providers/ks/shawnee":{"family":"neighborhood","name":"Shawnee","state":"KS","zips":["66106","66113","66201","66202","66205","66222"],"missingPostal":[]},"/internet-providers/mountain-home-tn":{"family":"city","name":"Mountain Home","state":"TN","zips":["37684"],"missingPostal":[]},"/internet-providers/flagship-banks-of-miami-fl":{"family":"city","name":"Flagship Banks Of Miami","state":"FL","zips":["33121"],"missingPostal":[]},"/internet-providers/att-ma":{"family":"city","name":"At&t","state":"MA","zips":["01806"],"missingPostal":[]},"/internet-providers/ca/el-dorado-hills":{"family":"neighborhood","name":"El Dorado Hills","state":"CA","zips":["95630"],"missingPostal":[]},"/internet-providers/aaa-va":{"family":"city","name":"Aaa","state":"VA","zips":["22047"],"missingPostal":[]},"/internet-providers/ca/beverly-glen":{"family":"neighborhood","name":"Beverly Glen","state":"CA","zips":["90077","91403","91413","91423","91436","91495"],"missingPostal":[]},"/internet-providers/fresh-meadows-ny":{"family":"city","name":"Fresh Meadows","state":"NY","zips":["11365","11366"],"missingPostal":[]},"/internet-providers/la/glenmora":{"family":"neighborhood","name":"Glenmora","state":"LA","zips":["71448"],"missingPostal":[]},"/internet-providers/macon-ga":{"family":"city","name":"Macon","state":"GA","zips":["31201","31202","31203","31204","31205","31206","31207","31208","31209","31210","31211","31212","31213","31216","31217","31220","31221","31294","31295","31296","31297"],"missingPostal":[]},"/internet-providers/west-kennebunk-me":{"family":"city","name":"West Kennebunk","state":"ME","zips":["04094"],"missingPostal":[]},"/internet-providers/ca/balboa-island":{"family":"neighborhood","name":"Balboa Island","state":"CA","zips":["92625","92657","92661","92662"],"missingPostal":[]},"/internet-providers/la/harahan":{"family":"neighborhood","name":"Harahan","state":"LA","zips":["70001","70003","70094","70097","70121","70123"],"missingPostal":[]},"/internet-providers/american-express-ny":{"family":"city","name":"American Express","state":"NY","zips":["11025"],"missingPostal":[]},"/internet-providers/ct/fairfield":{"family":"neighborhood","name":"Fairfield","state":"CT","zips":["06601","06605","06673","06699","06838","06890"],"missingPostal":[]},"/internet-providers/ia/asbury":{"family":"neighborhood","name":"Asbury","state":"IA","zips":["52001","52002"],"missingPostal":[]},"/internet-providers/severance-co":{"family":"city","name":"Severance","state":"CO","zips":["80546"],"missingPostal":[]},"/internet-providers/allstate-insurance-co-pa":{"family":"city","name":"Allstate Insurance Co","state":"PA","zips":["19483"],"missingPostal":[]},"/internet-providers/fl/gotha":{"family":"neighborhood","name":"Gotha","state":"FL","zips":["32835","34761","34786"],"missingPostal":[]},"/internet-providers/ringle-wi":{"family":"city","name":"Ringle","state":"WI","zips":["54471"],"missingPostal":[]},"/internet-providers/vaughan-nc":{"family":"city","name":"Vaughan","state":"NC","zips":["27586"],"missingPostal":[]},"/internet-providers/wa/fairwood":{"family":"neighborhood","name":"Fairwood","state":"WA","zips":["98055","98057","98058"],"missingPostal":[]},"/internet-providers/wolcott-ct":{"family":"city","name":"Wolcott","state":"CT","zips":["06716"],"missingPostal":[]},"/internet-providers/alpine-al":{"family":"city","name":"Alpine","state":"AL","zips":["35014"],"missingPostal":[]},"/internet-providers/appalachian-pwr-va":{"family":"city","name":"Appalachian Pwr","state":"VA","zips":["24044"],"missingPostal":[]},"/internet-providers/fl/apopka":{"family":"neighborhood","name":"Apopka","state":"FL","zips":["32768"],"missingPostal":[]},"/internet-providers/mountain-pass-ca":{"family":"city","name":"Mountain Pass","state":"CA","zips":["92366"],"missingPostal":[]},"/internet-providers/peapack-nj":{"family":"city","name":"Peapack","state":"NJ","zips":["07977"],"missingPostal":[]},"/internet-providers/templeton-ma":{"family":"city","name":"Templeton","state":"MA","zips":["01468"],"missingPostal":[]},"/internet-providers/ashton-md":{"family":"city","name":"Ashton","state":"MD","zips":["20861"],"missingPostal":[]},"/internet-providers/east-point-ky":{"family":"city","name":"East Point","state":"KY","zips":["41216"],"missingPostal":[]},"/internet-providers/mcclusky-nd":{"family":"city","name":"Mcclusky","state":"ND","zips":["58463"],"missingPostal":[]},"/internet-providers/preston-ga":{"family":"city","name":"Preston","state":"GA","zips":["31824"],"missingPostal":[]},"/internet-providers/west-hills-ca":{"family":"city","name":"West Hills","state":"CA","zips":["91307","91308"],"missingPostal":[]},"/internet-providers/beresford-sd":{"family":"city","name":"Beresford","state":"SD","zips":["57004"],"missingPostal":[]},"/internet-providers/glandorf-oh":{"family":"city","name":"Glandorf","state":"OH","zips":["45848"],"missingPostal":[]},"/internet-providers/lewis-center-oh":{"family":"city","name":"Lewis Center","state":"OH","zips":["43035"],"missingPostal":[]},"/internet-providers/ma/newburyport":{"family":"neighborhood","name":"Newburyport","state":"MA","zips":["01952"],"missingPostal":[]},"/internet-providers/nm/dona-ana":{"family":"neighborhood","name":"Dona Ana","state":"NM","zips":["88004"],"missingPostal":[]},"/internet-providers/wa/aberdeen":{"family":"neighborhood","name":"Aberdeen","state":"WA","zips":["98537","98550"],"missingPostal":[]},"/internet-providers/ca/van-nuys":{"family":"neighborhood","name":"Van Nuys","state":"CA","zips":["91388","91402","91403","91412","91413","91416","91423","91426","91436","91495","91497"],"missingPostal":[]},"/internet-providers/craftsbury-common-vt":{"family":"city","name":"Craftsbury Common","state":"VT","zips":["05827"],"missingPostal":[]},"/internet-providers/easton-ct":{"family":"city","name":"Easton","state":"CT","zips":["06612"],"missingPostal":[]},"/internet-providers/gober-tx":{"family":"city","name":"Gober","state":"TX","zips":["75443"],"missingPostal":[]},"/internet-providers/hon-hi":{"family":"city","name":"Hon","state":"HI","zips":["96827","96835"],"missingPostal":[]},"/internet-providers/hunt-valley-md":{"family":"city","name":"Hunt Valley","state":"MD","zips":["21031","21065"],"missingPostal":[]},"/internet-providers/lee-center-ny":{"family":"city","name":"Lee Center","state":"NY","zips":["13363"],"missingPostal":[]},"/internet-providers/llano-nm":{"family":"city","name":"Llano","state":"NM","zips":["87543"],"missingPostal":[]},"/internet-providers/md/essex":{"family":"neighborhood","name":"Essex","state":"MD","zips":["21220","21237"],"missingPostal":[]},"/internet-providers/nc/high-meadows":{"family":"neighborhood","name":"High Meadows","state":"NC","zips":["27284","27285"],"missingPostal":[]},"/internet-providers/prudence-island-ri":{"family":"city","name":"Prudence Island","state":"RI","zips":["02872"],"missingPostal":[]},"/internet-providers/sc/parker":{"family":"neighborhood","name":"Parker","state":"SC","zips":["29604","29606","29608","29610","29611","29612"],"missingPostal":[]},"/internet-providers/bank-of-america-wa":{"family":"city","name":"Bank Of America","state":"WA","zips":["98184"],"missingPostal":[]},"/internet-providers/ca/orangevale":{"family":"neighborhood","name":"Orangevale","state":"CA","zips":["95610","95611","95628","95630","95661","95671","95763"],"missingPostal":[]},"/internet-providers/id/homedale":{"family":"neighborhood","name":"Homedale","state":"ID","zips":["83676"],"missingPostal":[]},"/internet-providers/mn/blaine":{"family":"neighborhood","name":"Blaine","state":"MN","zips":["55434","55448","55449"],"missingPostal":[]},"/internet-providers/nassau-de":{"family":"city","name":"Nassau","state":"DE","zips":["19969"],"missingPostal":[]},"/internet-providers/nc/fearrington-village":{"family":"neighborhood","name":"Fearrington Village","state":"NC","zips":["27228"],"missingPostal":[]},"/internet-providers/pa/masontown":{"family":"neighborhood","name":"Masontown","state":"PA","zips":["15338","15351","15410","15454","15458","15460","15476"],"missingPostal":[]},"/internet-providers/va/franconia":{"family":"neighborhood","name":"Franconia","state":"VA","zips":["22122","22150","22151","22161","22303","22304","22310","22311","22312","22313","22315","22333","22334"],"missingPostal":[]},"/internet-providers/wi/lannon":{"family":"neighborhood","name":"Lannon","state":"WI","zips":["53051","53052","53089"],"missingPostal":[]},"/internet-providers/az/chris-town-travel-trailer-and-mobile-home-park":{"family":"neighborhood","name":"Chris-Town Travel Trailer and Mobile Home Park","state":"AZ","zips":["85012","85013","85015","85017"],"missingPostal":[]},"/internet-providers/ma/hingham":{"family":"neighborhood","name":"Hingham","state":"MA","zips":["02025","02045","02189","02191"],"missingPostal":[]},"/internet-providers/martel-oh":{"family":"city","name":"Martel","state":"OH","zips":["43335"],"missingPostal":[]},"/internet-providers/penn-nd":{"family":"city","name":"Penn","state":"ND","zips":["58362"],"missingPostal":[]},"/internet-providers/sc/wedgewood":{"family":"neighborhood","name":"Wedgewood","state":"SC","zips":["29168"],"missingPostal":[]},"/internet-providers/decker-mt":{"family":"city","name":"Decker","state":"MT","zips":["59025"],"missingPostal":[]},"/internet-providers/east-mc-keesport-pa":{"family":"city","name":"East Mc Keesport","state":"PA","zips":["15035"],"missingPostal":[]},"/internet-providers/hartford-il":{"family":"city","name":"Hartford","state":"IL","zips":["62048"],"missingPostal":[]},"/internet-providers/hotchkiss-co":{"family":"city","name":"Hotchkiss","state":"CO","zips":["81419"],"missingPostal":[]},"/internet-providers/independence-wv":{"family":"city","name":"Independence","state":"WV","zips":["26374"],"missingPostal":[]},"/internet-providers/la/avondale":{"family":"neighborhood","name":"Avondale","state":"LA","zips":["70094","70096","70123"],"missingPostal":[]},"/internet-providers/ny/south-valley-stream":{"family":"neighborhood","name":"South Valley Stream","state":"NY","zips":["11413","11422","11516","11536","11557","11598"],"missingPostal":[]},"/internet-providers/pa/denver":{"family":"neighborhood","name":"Denver","state":"PA","zips":["17567","17569","17578"],"missingPostal":[]},"/internet-providers/rhome-tx":{"family":"city","name":"Rhome","state":"TX","zips":["76078"],"missingPostal":[]},"/internet-providers/sam-norwood-tx":{"family":"city","name":"Sam Norwood","state":"TX","zips":["79077"],"missingPostal":[]},"/internet-providers/terreton-id":{"family":"city","name":"Terreton","state":"ID","zips":["83450"],"missingPostal":[]},"/internet-providers/trinchera-co":{"family":"city","name":"Trinchera","state":"CO","zips":["81081"],"missingPostal":[]},"/internet-providers/westons-mills-ny":{"family":"city","name":"Westons Mills","state":"NY","zips":["14788"],"missingPostal":[]},"/internet-providers/white-castle-la":{"family":"city","name":"White Castle","state":"LA","zips":["70788"],"missingPostal":[]},"/internet-providers/wv/logan":{"family":"neighborhood","name":"Logan","state":"WV","zips":["25624","25625","25637","25639","25646","25649","25653"],"missingPostal":[]}},"redirects":[{"from":"/internet-providers/zip/56682","to":"/check-availability/?zip=56682","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/98493","to":"/check-availability/?zip=98493","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/19176","to":"/check-availability/?zip=19176","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/36549","to":"/check-availability/?zip=36549","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/20184","to":"/check-availability/?zip=20184","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/06382","to":"/check-availability/?zip=06382","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/08059","to":"/check-availability/?zip=08059","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/27099","to":"/check-availability/?zip=27099","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/18328","to":"/check-availability/?zip=18328","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/85083","to":"/check-availability/?zip=85083","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/39339","to":"/check-availability/?zip=39339","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/93101","to":"/check-availability/?zip=93101","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/29102","to":"/check-availability/?zip=29102","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/39407","to":"/check-availability/?zip=39407","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/68713","to":"/check-availability/?zip=68713","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/03105","to":"/check-availability/?zip=03105","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/30642","to":"/check-availability/?zip=30642","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/80997","to":"/check-availability/?zip=80997","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/01824","to":"/check-availability/?zip=01824","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/23320","to":"/check-availability/?zip=23320","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/16116","to":"/check-availability/?zip=16116","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/22539","to":"/check-availability/?zip=22539","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/29405","to":"/check-availability/?zip=29405","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/53288","to":"/check-availability/?zip=53288","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/57049","to":"/check-availability/?zip=57049","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/81502","to":"/check-availability/?zip=81502","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/19806","to":"/check-availability/?zip=19806","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/20185","to":"/check-availability/?zip=20185","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/22542","to":"/check-availability/?zip=22542","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/80817","to":"/check-availability/?zip=80817","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/82301","to":"/check-availability/?zip=82301","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/11737","to":"/check-availability/?zip=11737","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/12345","to":"/check-availability/?zip=12345","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/29804","to":"/check-availability/?zip=29804","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/30503","to":"/check-availability/?zip=30503","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/80160","to":"/check-availability/?zip=80160","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/80239","to":"/check-availability/?zip=80239","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/20565","to":"/check-availability/?zip=20565","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/23325","to":"/check-availability/?zip=23325","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/35742","to":"/check-availability/?zip=35742","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/48391","to":"/check-availability/?zip=48391","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/49003","to":"/check-availability/?zip=49003","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/64836","to":"/check-availability/?zip=64836","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/67749","to":"/check-availability/?zip=67749","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/80938","to":"/check-availability/?zip=80938","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/85194","to":"/check-availability/?zip=85194","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/85282","to":"/check-availability/?zip=85282","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/89151","to":"/check-availability/?zip=89151","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"},{"from":"/internet-providers/zip/96861","to":"/check-availability/?zip=96861","status":301,"reason":"RECENT_GSC_EXACT_ZIP_LOOKUP"}]};

assert.equal(createHash('sha256').update(JSON.stringify(overlay)).digest('hex'),'13ef0c8f7a724d88d50c514d6ebfd77039ce68c3aa26146829aa66cc8dfcdd9d','Review overlay mismatch');
assert.equal(Object.keys(overlay.guides).length,167);assert.equal(overlay.redirects.length,49);
const changes=[];
function edit(file,pairs){let s=fs.readFileSync(file,'utf8');for(const [from,to] of pairs){assert.equal(s.split(from).length,2,'Unexpected source anchor in '+file+': '+from);s=s.replace(from,to);}changes.push([file,s]);}
edit('src/lib/historical-location-guides.mjs',[
 ["const data=JSON.parse(readFileSync(resolve('src/data/geography/historical-location-guides.json'),'utf8'));","const baselineData=JSON.parse(readFileSync(resolve('src/data/geography/historical-location-guides.json'),'utf8'));\nconst priorityData=JSON.parse(readFileSync(resolve('src/data/geography/priority-route-overlay.json'),'utf8')).guides;\nfor(const p of Object.keys(priorityData))if(Object.hasOwn(baselineData,p))throw Error('Priority guide overlaps baseline '+p);\nconst data={...baselineData,...priorityData};"],
 ["export function listHistoricalLocationPaths(){return Object.keys(data).filter(p=>!isFinalTargetExpansion(p));}","export function listBaselineHistoricalLocationPaths(){return Object.keys(baselineData).filter(p=>!isFinalTargetExpansion(p));}\nexport function listPriorityLocationPaths(){return Object.keys(priorityData);}\nexport function listHistoricalLocationPaths(){return [...listBaselineHistoricalLocationPaths(),...listPriorityLocationPaths()];}"]
]);
edit('src/lib/seo-publication.mjs',[
 ["import {listHistoricalLocationPaths} from './historical-location-guides.mjs';","import {listBaselineHistoricalLocationPaths,listPriorityLocationPaths} from './historical-location-guides.mjs';"],
 ["for(const p of listHistoricalLocationPaths())","for(const p of listBaselineHistoricalLocationPaths())"],
 ["export function listLegacySeoDispositions(){return legacyRows;}",[
 "// Recent GSC priority recovery: preserve the original source locks above.",
 "const priorityOverlay=JSON.parse(readFileSync(resolve('src/data/geography/priority-route-overlay.json'),'utf8'));",
 "const priorityPaths=listPriorityLocationPaths();",
 "if(priorityPaths.length!==167||priorityOverlay.redirects.length!==49)throw Error('Invalid priority route inventory');",
 "for(const p of priorityPaths){",
 " const previous=decisions.get(p),legacy=byLegacyPath.get(p),g=priorityOverlay.guides[p];",
 " if((previous&&previous.decision!=='WITHHELD')||!legacy||!legacy.inLegacyInventory||redirectSources.has(p)||!['city','neighborhood'].includes(g.family)||g.zips.some(z=>getZipMarket(z)?.state!==g.state))throw Error('Invalid priority guide '+p);",
 " utility(p,'historical-location','RECENT_GSC_EXACT_LEGACY_IDENTITY_AND_POSTAL_LOOKUP');",
 " const updated={...legacy,action:'RETAIN_SHOPPING_OR_REVIEW',reason:'RECENT_GSC_EXACT_LEGACY_IDENTITY_AND_POSTAL_LOOKUP',destination:null};legacyRows[legacyRows.indexOf(legacy)]=updated;byLegacyPath.set(p,updated);",
 "}",
 "for(const r of priorityOverlay.redirects){",
 " const zip=r.from.split('/').at(-1),legacy=byLegacyPath.get(r.from),d=decisions.get(r.from);",
 " if(!/^\\d{5}$/.test(zip)||r.from!=='/internet-providers/zip/'+zip||r.to!=='/check-availability/?zip='+zip||r.status!==301||!getZipMarket(zip)||!legacy||!legacy.inLegacyInventory||redirectSources.has(r.from)||(d&&d.decision!=='WITHHELD'))throw Error('Invalid priority ZIP redirect '+r.from);",
 " if(!['INDEX','NOINDEX_FOLLOW'].includes(decisions.get('/check-availability')?.decision))throw Error('Missing exact lookup destination');",
 " const updated={...legacy,action:'EXACT_REDIRECT',reason:r.reason,destination:r.to};legacyRows[legacyRows.indexOf(legacy)]=updated;byLegacyPath.set(r.from,updated);approved.push(r);redirectSources.add(r.from);",
 "}",
 "export function listLegacySeoDispositions(){return legacyRows;}"
 ].join('\n')]
]);
for(const [f,s] of changes)fs.writeFileSync(f,s);
fs.writeFileSync('src/data/geography/priority-route-overlay.json',JSON.stringify(overlay));
console.log('Prepared 167 exact historical location guides and 49 exact ZIP redirects.');
FINAL_ROUTES

# Apply the scoped shopping overlay after the verified source corrections.
node ../corrections/mobile-checkout/layout.mjs
node ../corrections/mobile-checkout/form.mjs
node ../corrections/mobile-checkout/receipt.mjs
node --test ../netlify/tests/receipt-core.test.mjs
# Recompile final static data and recheck all shopper paths and source evidence.
npm run prebuild
node scripts/verify-phase4-shopping.mjs
node --input-type=module - <<'FINAL_GATE'
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {lookupZip,sortMarketOffers} from './src/lib/client/static-market.mjs';
import {listZipCodes} from './src/lib/commercial-market.mjs';
import {listRenderablePaths,listIndexablePaths,listProposedRedirects,getSeoDisposition,listLegacySeoDispositions,canonicalFor} from './src/lib/seo-publication.mjs';
import {planSitemapParts,planNetlifyRedirects} from './scripts/generate-sitemap.mjs';
const overlay=JSON.parse(fs.readFileSync('src/data/geography/priority-route-overlay.json','utf8'));
const index=listIndexablePaths(),rendered=new Set(listRenderablePaths()), redirects=listProposedRedirects();
assert.equal(rendered.size,56812);assert.equal(index.length,48731);assert.equal(redirects.length,405);
assert.equal(planSitemapParts(index).reduce((s,p)=>s+p.urls.length,0),48731);
assert.equal(planNetlifyRedirects(true).length,405);
for(const p of Object.keys(overlay.guides)){assert.equal(getSeoDisposition(p).decision,'NOINDEX_FOLLOW');assert(rendered.has(p));}
for(const r of overlay.redirects){assert(redirects.some(x=>x.from===r.from&&x.to===r.to&&x.status===301));assert(!rendered.has(r.from));}
const e=JSON.parse(fs.readFileSync('src/data/research/provider-zip-research.json','utf8'));
let last='',data;globalThis.fetch=async url=>{const f=url.split('/').at(-1);if(f!==last){last=f;data=JSON.parse(fs.readFileSync('public/data/markets/'+f,'utf8'));}return {ok:true,status:200,json:async()=>data};};
let wired=0,supp=0;const zips=listZipCodes().sort();
for(const z of zips){const m=await lookupZip(z);for(const p of [...m.providers,...m.wirelessOptions]){const points=Object.entries(p.reportedCoverage||{});assert(points.length,z+' '+p.slug);for(const [t,v] of points)assert.deepEqual(v,e[p.slug][z][t].slice(2,4));}wired+=m.providers.length;supp+=m.wirelessOptions.length;}
assert.equal(zips.length,41209);assert.equal(wired,26283);assert.equal(supp,91290);
const c=await lookupZip('45202');assert.equal(sortMarketOffers(c.providers,'recommended','all')[0].slug,'spectrum');
assert.deepEqual(c.wirelessOptions.find(p=>p.slug==='att-air').reportedCoverage.fixed_wireless,[1982,2788]);
assert.deepEqual(c.wirelessOptions.find(p=>p.slug==='tmobile-5g').reportedCoverage.fixed_wireless,[2276,2788]);
assert.deepEqual(c.wirelessOptions.find(p=>p.slug==='starlink').reportedCoverage.satellite,[2788,2788]);
console.log('FINAL_GATE: 41209 ZIP records, 117573 coverage assignments, 56812 renderable paths, 48731 indexable URLs, 405 redirects.');
FINAL_GATE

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

# Final production artifact verification. Netlify must not publish an incomplete sitemap.
node --input-type=module - <<'FINAL_ARTIFACT'
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {listIndexablePaths,canonicalFor} from './src/lib/seo-publication.mjs';
const authorized=process.env.I4A_RELEASE_AUTHORIZED==='true';
if(process.env.CONTEXT==='production')assert(authorized,'Production indexing must be authorized');
const d=JSON.parse(fs.readFileSync('dist/sitemap-debug.json','utf8'));
assert.equal(d.totalUrls,authorized?48731:0);
if(authorized){
 const urls=d.chunks.flatMap(c=>[...fs.readFileSync('dist/'+c.file,'utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]));
 assert.equal(new Set(urls).size,48731);
 assert.deepEqual(urls.sort(),listIndexablePaths().map(canonicalFor).sort());
 assert(fs.readFileSync('dist/robots.txt','utf8').includes('Sitemap: https://internet-4-all.com/sitemap.xml'));
 assert.equal(fs.readFileSync('dist/_redirects','utf8').trim().split('\n').length,405);
}
console.log('Final generated sitemap, robots, and redirects verified.');
FINAL_ARTIFACT
