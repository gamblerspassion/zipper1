/** Source-only publication decisions. A template candidate is not automatically indexable. */
import {readFileSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {getRouteRecord,getPostalRole,listRoutePaths,listLegacyPaths,getLegacyDisposition} from './geographic-routes.mjs';
import {getPhase5CandidatePaths,getPublicationDisposition} from './phase3-dispositions.mjs';
import {getCityMarket,getNeighborhoodMarket,getZipEvidence,getCommercialProviders,getZipMarket,getStateMarket} from './commercial-market.mjs';
import {listBaselineHistoricalLocationPaths,listPriorityLocationPaths} from './historical-location-guides.mjs';
import {listHistoricalEditorialPaths} from './historical-editorial-guides.mjs';
import {listSupplementalExpansionPaths,getSupplementalExpansionFamily,expansionStateDirectory} from './supplemental-local.mjs';
import {listOriginalProviderReferences} from './original-provider-reference.mjs';
import {getSupplementalMarket} from './supplemental-market.mjs';
import {listRecoveredCityPaths} from './recovered-city-shopping.mjs';
import {listRecoveredNeighborhoodPaths} from './recovered-neighborhood-shopping.mjs';
import {SITE_ORIGIN} from './site-identity.mjs';
export const SITE=SITE_ORIGIN;
export const normalizePath=p=>{if(typeof p!=='string'||!p.startsWith('/')||p.startsWith('//')||/[?#\\\s]/.test(p))return null;return p==='/404.html'?'/404':p.replace(/\/+$/,'')||'/';};
export const canonicalFor=p=>{const path=normalizePath(p);if(!path)throw Error('Invalid canonical path '+p);return SITE+(path==='/'?'/':path+'/');};
const inventory=JSON.parse(readFileSync(resolve('src/data/geography/original-template-inventory.json'),'utf8'));
const decisions=new Map(), records=new Map(listRoutePaths().map(p=>[p,getRouteRecord(p)]));
const candidate=new Set(getPhase5CandidatePaths());
const set=(path,family,decision,reason)=>decisions.set(path,{path,family,decision,reason});
const index=(p,f,r)=>set(p,f,'INDEX',r),utility=(p,f,r)=>set(p,f,'NOINDEX_FOLLOW',r);
const isIndex=p=>decisions.get(p)?.decision==='INDEX';
const setKey=zips=>[...new Set(zips)].sort().join(',');
const sameSet=(a,b)=>setKey(a)===setKey(b);
const cityRows=new Map();
for(const [p,r] of records)if(r.family==='city'&&candidate.has(p))cityRows.set(p,getCityMarket(r.market));
// The commercial territory is determined by the approved all-speed targeting ledger.
// No additional ZIP-count, partial-footprint, duplicate-provider-set or gigabit gate.
// Distinct content is supplied by the exact local identity, shopping evidence and ZIP/technology guide.
for(const [p,r] of records){
 if(!candidate.has(p)){set(p,r.family,'WITHHELD','UNRESOLVED_GEOGRAPHIC_EVIDENCE');continue;}
 if(r.family==='city'){
  const m=cityRows.get(p);if(!m?.providers.length)throw Error('Missing qualified city evidence '+p);
  index(p,r.family,'APPROVED_ALL_SPEED_CITY_TARGET_WITH_LOCAL_SHOPPING');
 }else if(r.family==='neighborhood'){
  const m=getNeighborhoodMarket(r.market);if(!m?.providers.length||!m.zips.length)throw Error('Missing qualified neighborhood evidence '+p);
  index(p,r.family,'VERIFIED_FIN_NAMED_AREA_WITH_ASSOCIATED_ZIP_SHOPPING');
 }else if(r.family==='provider-city'){
  const m=cityRows.get(r.parent);if(!m?.zips.some(z=>getZipEvidence(z).some(v=>v.slug===r.provider)))throw Error('Missing qualified provider-city evidence '+p);
  index(p,r.family,'ORIGINAL_INDIVIDUAL_PROVIDER_TARGET_WITH_LOCAL_SHOPPING');
 }else if(r.family==='zip'){
  if(getPostalRole(r.market)?.role!=='INDEPENDENT_ZIP_DETAIL'||!(getZipEvidence(r.market).length||(r.coverage==='EXACT_APPROVED_SUPPLEMENTAL_ZIP_REPORT'&&getSupplementalMarket([r.market]).length)))throw Error('Missing independent ZIP evidence '+p);
  index(p,r.family,'ORIGINAL_FIN_INDEPENDENT_ZIP_TARGET');
 }else if(['state','provider','provider-state','comparison'].includes(r.family))index(p,r.family,'SUPPORTED_DIRECTORY_OR_COMPARISON');
 else throw Error('Unclassified route family '+r.family);
}
// Inventory of actual supporting templates, not arbitrary legacy URL guesses.
const pendingStatic=new Set(['/internet-affordability-index','/business-internet','/bill-analyzer','/bill-shock','/switch','/tv-providers','/cable-tv','/bundles','/internet-and-phone','/speed-test']);
for(const p of inventory.staticPaths){if(p==='/provider-programs'){set(p,'support','REDIRECT','EXISTING_ASSISTANCE_EQUIVALENT');continue;}if(p==='/404'||pendingStatic.has(p))utility(p,'support',p==='/404'?'ERROR_PAGE':'LEGACY_CLAIMS_REQUIRE_SOURCE_REVIEW');else index(p,'support','RETAINED_SUPPORTING_TEMPLATE');}
const blogDir=resolve('src/content/blog'),categories=new Map();
for(const file of readdirSync(blogDir).filter(f=>f.endsWith('.md'))){const body=readFileSync(resolve(blogDir,file),'utf8');const fm=body.split('---')[1]||'';if(/^draft:\s*true\s*$/m.test(fm))continue;const category=fm.match(/^category:\s*["']?([a-z-]+)/m)?.[1];if(category)categories.set(category,(categories.get(category)||0)+1);index('/blog/'+file.slice(0,-3),'blog','REVIEWED_ARTICLE');}
// A single query-based shopping utility, not an indexable geographic page.
utility('/zip-results','support','EXACT_ZIP_SHOPPING_UTILITY');
for(const cat of ['guides','comparisons','news','tips','deals','technology','moving']){const p='/blog/category/'+cat;if(categories.get(cat))index(p,'blog-category','NONEMPTY_ARTICLE_CATEGORY');else utility(p,'blog-category','EMPTY_CATEGORY');}
for(const p of getCommercialProviders()){index('/deals/'+p.slug,'deals-provider','AUTHORIZED_PROVIDER_OFFER_GUIDE');utility('/speed-test/'+p.slug,'speedtest-provider','LEGACY_SPEED_CLAIMS_REQUIRE_REVIEW');}
for(const p of candidate){const r=records.get(p);if(r.family==='state')index('/cheap-internet/'+r.state.toLowerCase(),'cheap-state','SUPPORTED_STATE_PRICE_GUIDE');}
for(const slug of ['seniors','low-income','rural','gaming','streaming','apartments','students','work-from-home','small-business','large-households','smart-home'])utility('/internet-for/'+slug,'audience','LEGACY_GUIDE_CLAIMS_REQUIRE_REVIEW');
for(const slug of ['fiber','cable','dsl','satellite','5g','fixed-wireless'])utility('/internet-types/'+slug,'internet-type','LEGACY_TECHNOLOGY_CLAIMS_REQUIRE_REVIEW');
for(const slug of ['spectrum','xfinity','comcast','att','cox','frontier'])utility('/switch/'+slug+'-alternatives','switch-provider','LEGACY_PRICE_AND_CONTRACT_CLAIMS_REQUIRE_REVIEW');
// Exact historically clicked location URLs remain accessible even outside the commercial target.
// These narrowly selected lookup guides are not commercial landing pages.
for(const p of listBaselineHistoricalLocationPaths()){if(['INDEX','NOINDEX_FOLLOW','REDIRECT'].includes(decisions.get(p)?.decision))throw Error('Legacy location collision '+p);utility(p,'historical-location','EXACT_LEGACY_IDENTITY_AND_POSTAL_LOOKUP');}
for(const v of listHistoricalEditorialPaths()){if(['INDEX','NOINDEX_FOLLOW','REDIRECT'].includes(decisions.get(v.path)?.decision))throw Error('Legacy editorial collision '+v.path);set(v.path,v.family,v.index?'INDEX':'NOINDEX_FOLLOW','REVIEWED_HISTORICAL_EDUCATIONAL_OR_LOOKUP_GUIDE');}
// Supplemental publication is a distinct evidence-backed expansion; the nine wired candidate rules are unchanged.
// Existing historical routes are upgraded in place, never duplicated or mass redirected.
for(const p of listSupplementalExpansionPaths()){
 const old=decisions.get(p),family=getSupplementalExpansionFamily(p);
 if(old?.decision==='INDEX'&&!(old.family==='historical-provider'&&family==='historical-provider'))throw Error('Supplemental index collision '+p);
 if(old?.decision==='REDIRECT'||old?.decision==='WITHHELD')throw Error('Supplemental original hold/redirect collision '+p);
 index(p,family,'SUPPLEMENTAL_EXACT_POSTAL_NETWORK_EVIDENCE_AND_LOCAL_COMPARISON');
}
for(const v of listOriginalProviderReferences()){if(['INDEX','NOINDEX_FOLLOW','REDIRECT'].includes(decisions.get(v.path)?.decision))throw Error('Original provider collision '+v.path);utility(v.path,'historical-provider-reference','RESTORED_ORIGINAL_BRAND_INFORMATIONAL_ONLY');}
for(const p of listRecoveredCityPaths()){if(decisions.has(p))throw Error('Recovered city publication collision '+p);utility(p,'city','EXACT_POSTAL_SHOPPING_WITHOUT_INDEPENDENT_TARGET_CORROBORATION');}
for(const p of listRecoveredNeighborhoodPaths()){if(decisions.get(p)?.decision!=='WITHHELD')throw Error('Recovered neighborhood publication collision '+p);utility(p,'neighborhood','ASSOCIATED_ZIP_SHOPPING_WITHOUT_INDEPENDENT_AREA_CORROBORATION');}
// Restore the historical MetroNet brand URL as a distinct legacy-price and current-service guide.
if(decisions.has('/provider/metronet'))throw Error('MetroNet publication collision');
index('/provider/metronet','provider-legacy-brand','RESTORED_METRONET_BRAND_GUIDE');
// Same-name, same-parent neighborhood duplicates: retain both pages for shoppers.
// Prefer the original URL for organic search; do not merge ZIP evidence or redirect
// until geographic reconciliation confirms the appropriate scope.
export const metadataNeighborhoodAliases=JSON.parse(readFileSync(resolve('src/data/geography/metadata-neighborhood-aliases.json'),'utf8'));
for(const {alternate,preferred} of metadataNeighborhoodAliases){
 const a=records.get(alternate),b=records.get(preferred);
 if(a?.family!=='neighborhood'||b?.family!=='neighborhood'||a.name!==b.name||a.parent!==b.parent||a.state!==b.state||a.legacy||!b.legacy||!isIndex(alternate)||!isIndex(preferred))throw Error('Invalid metadata neighborhood alias '+alternate);
 utility(alternate,'neighborhood','SAME_NAMED_NEIGHBORHOOD_PREFER_HISTORICAL_URL');
}
export function getSeoDisposition(path){return decisions.get(normalizePath(path))||null;}
export function listSeoDispositions(){return [...decisions.values()].sort((a,b)=>a.path.localeCompare(b.path));}
export function isIndexable(path){return isIndex(normalizePath(path));}
export function listIndexablePaths(){return listSeoDispositions().filter(r=>r.decision==='INDEX').map(r=>r.path);}
export function listRenderablePaths(){return listSeoDispositions().filter(r=>['INDEX','NOINDEX_FOLLOW','REDIRECT'].includes(r.decision)).map(r=>r.path);}
// Deployment uses the reviewed public snapshot, not the private Search Console exports.
// Update only previously reviewed non-redirect paths whose publication disposition now resolves.
// The final snapshot digest was independently calculated from the accepted private research source.
const digest=b=>createHash('sha256').update(b).digest('hex');
const releaseBytes=readFileSync(resolve('src/data/geography/public-release-ledger.json.gz'));
if(digest(releaseBytes)!=='e2f7dcc7dbddfe27f9f9577f7392fc0864c0c5a69644399400a264e302b1c636')throw Error('Reviewed public release ledger mismatch');
const release=JSON.parse(gunzipSync(releaseBytes));
if(release.schema!==1||release.indexableCount!==47921||release.renderableCount!==48299||release.legacyRows.length!==69810||release.unresolvedHistoricalPositivePaths.length!==0)throw Error('Unexpected base public release inventory');
if(listIndexablePaths().length!==48731||listRenderablePaths().length!==56638)throw Error('Final publication inventory differs from reviewed source');
const legacyRows=release.legacyRows.map(r=>{const d=decisions.get(r.path);if(r.action==='EXACT_REDIRECT'||!d||!['INDEX','NOINDEX_FOLLOW'].includes(d.decision))return r;return {...r,action:d.decision==='INDEX'?'RETAIN_INDEXABLE':'RETAIN_SHOPPING_OR_REVIEW',reason:d.reason,destination:null};});
if(new Set(legacyRows.map(r=>r.path)).size!==69810||digest(JSON.stringify(legacyRows))!=='eb249283934594efa9af0d1b802a087d220cc1ce7c2a139055802f12ededad94')throw Error('Final historical URL dispositions differ from reviewed private-source audit');
const approved=release.approvedRedirects;
if(new Set(approved.map(r=>r.from)).size!==356||approved.length!==356||digest(JSON.stringify(approved))!=='bcf11191e028454238f8b936080fbfd459abcf6d6666cb0516d173d6cb8f514b')throw Error('Unexpected approved redirect inventory');
const byLegacyPath=new Map(legacyRows.map(r=>[r.path,r])), redirectSources=new Set(approved.map(r=>r.from));
for(const r of approved){const match=byLegacyPath.get(r.from),destination=normalizePath(r.to.split('?')[0]);if(!match||match.action!=='EXACT_REDIRECT'||match.destination!==r.to||r.status!==301||!['INDEX','NOINDEX_FOLLOW'].includes(decisions.get(destination)?.decision)||redirectSources.has(destination))throw Error('Invalid release redirect '+r.from);}
const reviewedLegacyRows=legacyRows.slice();
const supplementalCheapStates=[];
for(const {state,path:parent} of expansionStateDirectory()){
 const p="/cheap-internet/"+state.toLowerCase();
 if(decisions.has(p)){if(decisions.get(p).family!=="cheap-state"||decisions.get(p).decision!=="INDEX")throw Error("Cheap-state publication collision "+p);continue;}
 const market=getStateMarket(state);
 if(!/^[A-Z]{2}$/.test(state)||!market||market.state!==state||!market.zips.length||decisions.get(parent)?.decision!=="INDEX"||redirectSources.has(p))throw Error("Unverified supplemental cheap-state route "+p);
 utility(p,"cheap-state","SUPPLEMENTAL_STATE_SHOPPING_GUIDE");
 supplementalCheapStates.push(p);
 const i=legacyRows.findIndex(r=>r.path===p);
 if(i>=0){if(legacyRows[i].action==="EXACT_REDIRECT"||legacyRows[i].action==="RETAIN_INDEXABLE")throw Error("Reviewed historical route collision "+p);legacyRows[i]={...legacyRows[i],action:"RETAIN_SHOPPING_OR_REVIEW",reason:decisions.get(p).reason,destination:null};}
}
if(supplementalCheapStates.length!==7||!supplementalCheapStates.includes("/cheap-internet/ak")||!supplementalCheapStates.includes("/cheap-internet/hi")||listRenderablePaths().length!==56645||listIndexablePaths().length!==48731)throw Error("Unexpected supplemental cheap-state publication delta: "+JSON.stringify(supplementalCheapStates));
export function listSupplementalCheapStatePaths(){return [...supplementalCheapStates].sort();}
export function listReviewedLegacySeoDispositions(){return reviewedLegacyRows.slice();}
// Recent GSC priority recovery: preserve the original source locks above.
const priorityOverlay=JSON.parse(readFileSync(resolve('src/data/geography/priority-route-overlay.json'),'utf8'));
const priorityPaths=listPriorityLocationPaths();
if(priorityPaths.length!==167||priorityOverlay.redirects.length!==49)throw Error('Invalid priority route inventory');
for(const p of priorityPaths){
 const previous=decisions.get(p),legacy=byLegacyPath.get(p),g=priorityOverlay.guides[p];
 if((previous&&previous.decision!=='WITHHELD')||!legacy||!legacy.inLegacyInventory||redirectSources.has(p)||!['city','neighborhood'].includes(g.family)||g.zips.some(z=>getZipMarket(z)?.state!==g.state))throw Error('Invalid priority guide '+p);
 utility(p,'historical-location','RECENT_GSC_EXACT_LEGACY_IDENTITY_AND_POSTAL_LOOKUP');
 const updated={...legacy,action:'RETAIN_SHOPPING_OR_REVIEW',reason:'RECENT_GSC_EXACT_LEGACY_IDENTITY_AND_POSTAL_LOOKUP',destination:null};legacyRows[legacyRows.indexOf(legacy)]=updated;byLegacyPath.set(p,updated);
}
for(const r of priorityOverlay.redirects){
 const zip=r.from.split('/').at(-1),legacy=byLegacyPath.get(r.from),d=decisions.get(r.from);
 if(!/^\d{5}$/.test(zip)||r.from!=='/internet-providers/zip/'+zip||r.to!=='/check-availability/?zip='+zip||r.status!==301||!getZipMarket(zip)||!legacy||!legacy.inLegacyInventory||redirectSources.has(r.from)||(d&&d.decision!=='WITHHELD'))throw Error('Invalid priority ZIP redirect '+r.from);
 if(!['INDEX','NOINDEX_FOLLOW'].includes(decisions.get('/check-availability')?.decision))throw Error('Missing exact lookup destination');
 const updated={...legacy,action:'EXACT_REDIRECT',reason:r.reason,destination:r.to};legacyRows[legacyRows.indexOf(legacy)]=updated;byLegacyPath.set(r.from,updated);approved.push(r);redirectSources.add(r.from);
}
export function listLegacySeoDispositions(){return legacyRows;}
export function listProposedRedirects(){return approved;}
export function listUnresolvedPositivePaths(){return release.unresolvedHistoricalPositivePaths;}
export function publicationSummary(){const counts={},families={},legacy={};for(const r of decisions.values()){counts[r.decision]=(counts[r.decision]||0)+1;const f=families[r.family]??={};f[r.decision]=(f[r.decision]||0)+1;}for(const r of legacyRows){legacy[r.action]=(legacy[r.action]||0)+1;}return {counts,families,legacy,knownLegacy:legacyRows.filter(r=>r.inLegacyInventory).length,postalLookupCount:41209,proposedRedirects:approved.length,unresolvedPositive:release.unresolvedHistoricalPositivePaths.length,releaseAuthorized:false,publicationEvidence:'private-recovery-archive'};}
