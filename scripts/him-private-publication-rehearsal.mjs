// Local CI rehearsal only. No deploy tool, receiver access, production flag or public output.
import {spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync,rmSync,existsSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
import {PRIVATE_OUTPUT,requirePreview} from '../src/lib/him-publication-mode.mjs';
import {SITE,listSeoDispositions,listRenderablePaths,getSeoDisposition,listProposedRedirects} from '../src/lib/seo-publication.mjs';
import {audit,walkPages,planParts} from './him-publication-draft.mjs';
requirePreview();
const root=resolve(PRIVATE_OUTPUT),evidence=resolve('evidence/private-publication');
assert(!existsSync(root),'Use a clean private rehearsal output directory');
const env={...process.env,HIM_PRIVATE_PUBLICATION_REHEARSAL:'true'};
function run(args,environment){const r=spawnSync(process.execPath,args,{env:environment,stdio:'inherit'});if(r.status!==0)throw Error('Private build subprocess failed: '+args[0]);}
mkdirSync(evidence,{recursive:true});
try{
 run(['scripts/compile-static-lookup.mjs'],process.env);
 run(['node_modules/astro/astro.js','build','--silent'],env);
 assert(existsSync(join(root,'index.html')),'Private HTML missing');
 const eligibility=listSeoDispositions().filter(r=>r.decision==='INDEX').map(({path,family})=>({path,family}));
 const expected=new Set(listRenderablePaths()),seen=new Set();
 function* pages(){for(const row of walkPages(root)){seen.add(row.path);yield row;}}
 const report=audit({pages:pages(),eligibility,origin:SITE,preview:false});
 const missing=[...expected].filter(p=>!seen.has(p)),unexpected=[...seen].filter(p=>!expected.has(p));
 const summary={...report.counts,errors:report.errors,missing,unexpected,duplicateTitleGroups:report.duplicateTitles.length,duplicateDescriptionGroups:report.duplicateDescriptions.length,privateOnly:true};
 writeFileSync(join(evidence,'rendered-audit.json'),JSON.stringify(summary,null,2));
 assert.deepEqual(missing,[]);assert.deepEqual(unexpected,[]);assert.deepEqual(report.errors,[]);
 const parts=planParts(report.entries,SITE);for(const part of parts.parts)writeFileSync(join(root,part.file),part.xml);writeFileSync(join(root,'sitemap.xml'),parts.index);
 // Only the existing on-site assistance redirect is active in this rehearsal.
 // Inherited I4A redirect proposals are not approved for the independent domain.
 assert.equal(getSeoDisposition('/provider-programs')?.decision,'REDIRECT');
 assert(['INDEX','NOINDEX_FOLLOW'].includes(getSeoDisposition('/low-income-internet')?.decision));
 const redirectHtml=readFileSync(join(root,'provider-programs/index.html'),'utf8');assert.match(redirectHtml,/url=\/low-income-internet\//i);
 writeFileSync(join(root,'_redirects'),'/provider-programs /low-income-internet/ 301!\n');
 writeFileSync(join(root,'robots.txt'),'User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: '+SITE+'/sitemap.xml\n');
 const headers=readFileSync(join(root,'_headers'),'utf8');assert(!/X-Robots-Tag:\s*noindex/i.test(headers));
 assert.equal(parts.parts.reduce((n,p)=>n+p.urls.length,0),eligibility.length);
 assert.equal(readdirSync(root).filter(n=>/^sitemap(?:-.*)?\.xml$/.test(n)).length,parts.parts.length+1);
 assert(!readFileSync(join(root,'robots.txt'),'utf8').includes('Disallow: /\n'));
 assert.equal(readFileSync(join(root,'_redirects'),'utf8'),'/provider-programs /low-income-internet/ 301!\n');
 Object.assign(summary,{sitemapUrls:eligibility.length,sitemapParts:parts.parts.map(p=>({file:p.file,count:p.urls.length})),activeLocalRedirects:1,inheritedRedirectsNotActivated:listProposedRedirects().length,defaultDeployDirectoryUntouched:true,orderSubmissionEnabled:false});
 writeFileSync(join(evidence,'summary.json'),JSON.stringify(summary,null,2));console.log(JSON.stringify(summary,null,2));
}finally{rmSync(root,{recursive:true,force:true});}
