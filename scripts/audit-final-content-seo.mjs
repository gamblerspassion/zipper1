/** Source-only content/navigation audit. Does not build pages, change publication flags, or write redirect rules. */
import {readFileSync,readdirSync,existsSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {listIndexablePaths,listRenderablePaths,listLegacySeoDispositions,listProposedRedirects,metadataNeighborhoodAliases,canonicalFor,publicationSummary,normalizePath} from '../src/lib/seo-publication.mjs';
import {listRecoveredCityPaths} from '../src/lib/recovered-city-shopping.mjs';
import {getTemplateMarket,listTemplatePaths} from '../src/lib/template-market.mjs';
import {getRouteRecord} from '../src/lib/geographic-routes.mjs';
import {localShoppingAdvice} from '../src/lib/local-shopping-advice.mjs';
import {supplementalLocalContext,listSupplementalExpansionPaths,expansionStateDirectory,expansionCityLinks} from '../src/lib/supplemental-local.mjs';
import {shoppingCopy} from '../src/lib/supplemental-copy.mjs';
import {getSupplementalMask} from '../src/lib/supplemental-market.mjs';
import {getZipEvidence} from '../src/lib/commercial-market.mjs';
import {internet4AllMetadata} from '../src/lib/i4a-metadata.mjs';
import {planSitemapParts} from './generate-sitemap.mjs';
const paths=new Set(listRenderablePaths()), index=listIndexablePaths(), errors=[],seen=new Set(), titles=new Map(), descriptions=new Map(), byFamily={},links=[];
const target=(source,dest)=>{if(!dest)return;const p=normalizePath(dest.split(/[?#]/)[0]);if(!p||!paths.has(p)){errors.push({source,dest,error:'unrenderable route'});return;}links.push([source,p]);};
const walk=p=>readdirSync(p,{withFileTypes:true}).flatMap(f=>f.isDirectory()?walk(p+'/'+f.name):[p+'/'+f.name]);
const files=[...walk('src/pages'),...walk('src/components'),...walk('src/content/blog')].filter(p=>/\.(astro|md)$/.test(p));let literalLinks=0;
for(const file of files){const body=readFileSync(file,'utf8');for(const m of body.matchAll(/(?:href=["']|\]\()([/][^\s"'`<>)}]+?)(?=["')])/g)){const p=m[1].split(/[?#]/)[0];if(p.includes('${')||p.startsWith('//')||existsSync('public'+p))continue;literalLinks++;target(file,m[1]);}}
const buyerGuides=JSON.parse(readFileSync('src/data/buyer-guides.json','utf8'));let reviewedGuides=0;
for(const [family,guides] of Object.entries(buyerGuides))for(const [slug,g] of Object.entries(guides)){const path=family==='static'?'/'+slug:({'audience':'/internet-for/','technology':'/internet-types/','switching':'/switch/'})[family]+slug;target('buyer-guides',path);reviewedGuides++;if(!g.title||!g.intro||g.tips.length<3||g.links.length<2)errors.push({path,error:'incomplete guide'});for(const l of g.links)target(path,l.path);}
let localRoutes=0,localWithoutAdvice=0,supplementalRoutes=0;
for(const family of ['city','neighborhood','zip','state','provider-city','provider-state'])for(const p of [...listTemplatePaths(family),...(family==='city'?listRecoveredCityPaths():[])]){
 const m=getTemplateMarket(p),r=getRouteRecord(p);if(!m){errors.push({p,error:'missing market'});continue;}localRoutes++;const a=localShoppingAdvice(m.zipCodes,r.provider||null);
 if(!a.tips.length)localWithoutAdvice++;
 if(a.total!==new Set(m.zipCodes).size||a.fiber>a.total||a.cable>a.total||a.alternateOnly>a.total)errors.push({p,error:'invalid ZIP counts'});
 if((!m.providers.length&&!m.zipCodes.some(z=>getSupplementalMask(z)))||m.zipCodes.length===0)errors.push({p,error:'empty local market'});
 for(const option of a.options){if(!m.zipCodes.some(z=>getSupplementalMask(z)&({'att-air':1,'starlink':2,'tmobile-5g':8}[option.slug]||0)))errors.push({p,error:'unsupported supplemental product'});target(p,'/provider/'+option.slug);}
 for(const o of m.providers){target(p,'/provider/'+o.slug);if(!m.zipCodes.some(z=>getZipEvidence(z).some(v=>v.slug===o.slug)))errors.push({p,error:'missing provider evidence'});}
 for(const l of [m.parent,...m.children,...m.zipLinks].filter(Boolean))target(p,l.path);
}
for(const p of listSupplementalExpansionPaths()){const c=supplementalLocalContext(p),s=shoppingCopy(c);supplementalRoutes++;if(!s.heading||!s.hero||!s.faqs.length||(c.location&&!s.localAdvice.length))errors.push({p,error:'missing supplemental content'});for(const l of [c.statePath,c.generalPath,c.providerStateLink,...(c.children||[]).map(x=>x.path),...(c.providerLinks||[]).map(x=>x.path),...(c.stateLinks||[]).map(x=>x.path)].filter(Boolean))target(p,l);}
for(const st of expansionStateDirectory()){target('/internet-providers',st.path);for(const l of expansionCityLinks(st.state))target(st.path,l.path);}
for(const p of index){const c=canonicalFor(p),m=internet4AllMetadata(p);if(seen.has(c))errors.push({p,error:'duplicate canonical'});seen.add(c);for(const [map,v,key] of [[titles,m.title,'title'],[descriptions,m.description,'description']]){if(!v?.trim()||map.has(v))errors.push({p,other:map.get(v),error:'missing or duplicate '+key});map.set(v,p);}}
const legacy=listLegacySeoDispositions(),redirects=listProposedRedirects(),sources=new Set(redirects.map(r=>r.from));for(const r of redirects){const dest=normalizePath(r.to.split('?')[0]);if(!paths.has(dest)||sources.has(dest)||r.status!==301)errors.push({r,error:'invalid redirect'});}
const aliases=metadataNeighborhoodAliases.map(a=>{const x=getTemplateMarket(a.alternate),y=getTemplateMarket(a.preferred),sameZipSet=[...x.zipCodes].sort().join(',')===[...y.zipCodes].sort().join(',');return {...a,sameZipSet,alternateZips:x.zipCodes,preferredZips:y.zipCodes,decision:sameZipSet?'RETAIN_NOINDEX_EXACT_IDENTITY':'RETAIN_NOINDEX_DIFFERENT_ZIP_SCOPE'};});
const ledger=legacy.map(r=>({...r,releaseTreatment:r.action==='RETAIN_INDEXABLE'?'INDEX':r.action==='RETAIN_SHOPPING_OR_REVIEW'?'ACCESSIBLE_NOINDEX':r.action==='EXACT_REDIRECT'?'PREPARED_301':r.action==='ZIP_LOOKUP_REVIEW'?'NOT_PUBLISHED_EXACT_ZIP_LOOKUP_AVAILABLE':'NOT_PUBLISHED_NO_VERIFIED_REPLACEMENT'}));
for(const r of ledger){byFamily[r.releaseTreatment]=(byFamily[r.releaseTreatment]||0)+1;}
if(publicationSummary().unresolvedPositive!==0)errors.push({error:'historical positive-click routes require resolution'});
const summary={publicationEvidence:publicationSummary().publicationEvidence,reviewedGuides,sourceFiles:files.length,blogs:files.filter(f=>f.endsWith('.md')).length,localRoutes,supplementalRoutes,localWithoutAdvice,literalLinks,generatedLinkChecks:links.length,indexable:index.length,uniqueTitles:titles.size,uniqueDescriptions:descriptions.size,uniqueCanonicals:seen.size,sitemapParts:planSitemapParts(index).length,renderable:paths.size,legacy:ledger.length,legacyTreatments:byFamily,redirects:redirects.length,aliases,errors};
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify({summary,ledger},null,0));console.log(JSON.stringify(summary,null,2));if(errors.length||localWithoutAdvice)process.exitCode=1;
