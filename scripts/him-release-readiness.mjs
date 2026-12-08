// Evidence only. Never writes to dist, enables production indexing or transmits an order.
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {SITE,listSeoDispositions,listIndexablePaths,listRenderablePaths,canonicalFor,getSeoDisposition,listProposedRedirects,listUnresolvedPositivePaths} from '../src/lib/seo-publication.mjs';
import {planParts} from './him-publication-draft.mjs';
assert.equal(SITE,'https://homeinternetmatch.com');
for(const key of ['I4A_RELEASE_AUTHORIZED','HIM_RELEASE_AUTHORIZED','HIM_ORDER_SUBMISSION_ENABLED'])assert.notEqual(process.env[key],'true',key);
const rows=listSeoDispositions(),index=listIndexablePaths(),render=listRenderablePaths(),set=new Set(render),sources=new Set(listProposedRedirects().map(r=>r.from));
assert.equal(new Set(index).size,index.length);assert(index.every(p=>set.has(p)));assert.equal(listUnresolvedPositivePaths().length,0);
const entries=index.map(path=>({url:canonicalFor(path),family:getSeoDisposition(path).family}));
const parts=planParts(entries,SITE);
assert.equal(parts.parts.reduce((n,p)=>n+p.urls.length,0),index.length);
const redirects=listProposedRedirects().map(r=>{const url=new URL(r.to,SITE),path=url.pathname.replace(/\/$/,'')||'/';assert.equal(url.origin,SITE);assert.equal(r.status,301);assert.notEqual(path,r.from);assert(!sources.has(path));assert(set.has(path));return {...r,scope:'inherited proposal; independent-domain approval required'};});
assert.equal(sources.size,redirects.length);
const netlify=readFileSync('netlify.toml','utf8');for(const key of ['I4A_RELEASE_AUTHORIZED','HIM_RELEASE_AUTHORIZED','HIM_ORDER_SUBMISSION_ENABLED'])assert(netlify.includes(key+' = "false"'));
const result={origin:SITE,publicationRecords:rows.length,provisionalIndexable:index.length,registryRenderable:render.length,sitemapParts:parts.parts.map(p=>({file:p.file,count:p.urls.length})),inheritedRedirectProposals:redirects.length,unresolvedHistoricalPositive:listUnresolvedPositivePaths().length,productionAuthorized:false,orderSubmissionEnabled:false,remaining:['final integrated rendered acceptance','independent production publication authorization and actual output verification','independent receiver configuration, access and retention approval','authorized synthetic receiver verification with stored reference and notification']};
mkdirSync('evidence/release-readiness',{recursive:true});
writeFileSync('evidence/release-readiness/summary.json',JSON.stringify(result,null,2));writeFileSync('evidence/release-readiness/redirect-proposals.json',JSON.stringify(redirects,null,2));console.log(JSON.stringify(result,null,2));
