import {readdirSync,readFileSync,writeFileSync,existsSync,unlinkSync} from 'node:fs';
import {join,relative} from 'node:path';
import {createHash} from 'node:crypto';
import {SITE,normalizePath,canonicalFor,listRenderablePaths,listIndexablePaths,getSeoDisposition,listProposedRedirects,listUnresolvedPositivePaths} from '../src/lib/seo-publication.mjs';
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const decode=s=>s.replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#39;',"'");
const redirectRules=new Map(listProposedRedirects().map(r=>[r.from,r]));
const attrs=tag=>Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(m=>[m[1].toLowerCase(),decode(m[2]??m[3])]));
export function inspectHtml(html){const head=html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1]||'';const tags=[...head.matchAll(/<(?:link|meta)\b[^>]*>/gi)].map(m=>attrs(m[0]));return {canonical:tags.filter(t=>t.rel==='canonical').map(t=>t.href),robots:tags.filter(t=>t.name==='robots').map(t=>t.content),description:tags.filter(t=>t.name==='description').map(t=>t.content),title:head.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim()||'',redirect:tags.some(t=>t['http-equiv']?.toLowerCase()==='refresh'),refreshTargets:tags.filter(t=>t['http-equiv']?.toLowerCase()==='refresh').map(t=>t.content?.match(/^\s*0\s*;\s*url\s*=\s*(.*?)\s*$/i)?.[1]||'')};}
export function validatePage(path,html,authorized){const d=getSeoDisposition(path),v=inspectHtml(html);const errors=[];if(d?.decision==='REDIRECT'){if(!v.redirect)errors.push('Expected redirect');else{const target=redirectRules.get(normalizePath(path))?.to;try{const actual=new URL(v.refreshTargets[0],SITE),expected=new URL(target,SITE);if(!target||v.refreshTargets.length!==1||!v.refreshTargets[0]||actual.origin!==expected.origin||normalizePath(actual.pathname)!==normalizePath(expected.pathname)||actual.search!==expected.search||actual.hash!==expected.hash)errors.push('Redirect destination mismatch');}catch{errors.push('Redirect destination mismatch');}}return errors;}if(!d||d.decision==='WITHHELD')errors.push('Unregistered rendered route');if(v.canonical.length!==1||v.canonical[0]!==canonicalFor(path))errors.push('Canonical mismatch');if(!v.title||v.description.length!==1||!v.description[0]?.trim())errors.push('Missing or conflicting metadata');const wanted=authorized?(d?.decision==='INDEX'?'index, follow':'noindex, follow'):'noindex, nofollow';if(v.robots.length!==1||v.robots[0]!==wanted)errors.push('Robots mismatch');return errors;}
// Stable, intent-based names for GSC diagnostics; never change the approved URL set.
const groups=Object.freeze({support:'main','cheap-state':'cheap-internet',state:'states',city:'cities',neighborhood:'neighborhoods',zip:'zip',provider:'providers','provider-legacy-brand':'providers','historical-provider':'providers','provider-city':'provider-cities','provider-state':'provider-states',comparison:'comparisons','historical-comparison':'comparisons','deals-provider':'deals',blog:'blog','blog-category':'blog'});
const sha256=s=>createHash('sha256').update(s).digest('hex');
export function planSitemapParts(paths,disposition=getSeoDisposition){
 const byGroup=new Map(), seen=new Set();
 for(const p of paths){const d=disposition(p);if(d?.decision!=='INDEX')throw Error('Non-indexable sitemap entry '+p);const group=groups[d.family];if(!group)throw Error('Unclassified indexable sitemap family '+d.family);const url=canonicalFor(p);if(seen.has(url))throw Error('Duplicate sitemap URL '+url);seen.add(url);if(!byGroup.has(group))byGroup.set(group,[]);byGroup.get(group).push(url);}
 const parts=[];for(const [group,urls] of [...byGroup].sort(([a],[b])=>a.localeCompare(b))){urls.sort();for(let i=0;i<urls.length;i+=10000){const file=`sitemap-${group}${urls.length>10000?'-'+(i/10000+1):''}.xml`;parts.push({file,group,urls:urls.slice(i,i+10000)});}}return parts;
}
export function writeSitemapFiles(dir,paths){
 const parts=planSitemapParts(paths), chunks=[];
 for(const part of parts){const xml='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+part.urls.map(u=>'<url><loc>'+esc(u)+'</loc></url>').join('')+'</urlset>';writeFileSync(join(dir,part.file),xml);chunks.push({file:part.file,group:part.group,urls:part.urls.length,first:part.urls[0],last:part.urls.at(-1),sha256:sha256(xml),bytes:Buffer.byteLength(xml)});}
 const index='<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+chunks.map(p=>'<sitemap><loc>'+SITE+'/'+p.file+'</loc></sitemap>').join('')+'</sitemapindex>';writeFileSync(join(dir,'sitemap.xml'),index);
 const debug={index:{file:'sitemap.xml',sha256:sha256(index),locCount:chunks.length},chunks,totalUrls:chunks.reduce((n,c)=>n+c.urls,0)};writeFileSync(join(dir,'sitemap-debug.json'),JSON.stringify(debug,null,2)+'\n');return debug;
}
export function planNetlifyRedirects(authorized){return listProposedRedirects().filter(r=>authorized||getSeoDisposition(r.from)?.decision==='REDIRECT').map(r=>`${r.from} ${r.to} ${r.status}${getSeoDisposition(r.from)?.decision==='REDIRECT'?'!':''}`);}
export function generateSitemap(dir='dist',authorized=process.env.I4A_RELEASE_AUTHORIZED==='true'){
 if(!existsSync(dir))throw Error('Missing Astro output');
 const expected=new Set(listRenderablePaths()),approved=new Set(listIndexablePaths()),seen=new Map(),errors=[];
 function walk(folder){for(const e of readdirSync(folder,{withFileTypes:true})){const p=join(folder,e.name);if(e.isDirectory())walk(p);else if(e.name==='index.html'||(folder===dir&&e.name==='404.html')){const path=e.name==='404.html'?'/404':normalizePath('/'+relative(dir,folder).split('\\').join('/'));if(seen.has(path))errors.push({path,error:'Duplicate route'});seen.set(path,p);for(const error of validatePage(path,readFileSync(p,'utf8'),authorized))errors.push({path,error});}}}
 walk(dir);for(const p of expected)if(!seen.has(p))errors.push({path:p,error:'Missing expected route'});
 const unresolved=listUnresolvedPositivePaths();if(authorized&&unresolved.length)errors.push({error:'Historical positive-click routes still require explicit resolution before release',count:unresolved.length});
 if(errors.length)throw Error(JSON.stringify({count:errors.length,examples:errors.slice(0,30)}));
 for(const name of readdirSync(dir))if(/^sitemap(?:[-_].*)?\.xml$/.test(name))unlinkSync(join(dir,name));
 const debug=writeSitemapFiles(dir,authorized?[...approved]:[]);
 writeFileSync(join(dir,'robots.txt'),'User-agent: *\nAllow: /\nDisallow: /api/\n'+(authorized?'\nSitemap: '+SITE+'/sitemap.xml\n':''));
 {const path=join(dir,'_redirects');if(existsSync(path))throw Error('Unexpected existing redirect rules: reconcile before release');writeFileSync(path,planNetlifyRedirects(authorized).join('\n')+'\n');}
 const summary={expected:expected.size,rendered:seen.size,indexApproved:approved.size,sitemapUrls:debug.totalUrls,sitemapParts:debug.chunks.length,releaseAuthorized:authorized,unresolvedHistoricalPositive:unresolved.length};console.log(JSON.stringify(summary));return summary;
}
if(process.argv[1]&&new URL(import.meta.url).pathname===process.argv[1])generateSitemap();
