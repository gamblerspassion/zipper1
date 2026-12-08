// Home Internet Match publication planning: inspect actual output, never modify preview or production.
import {readdirSync,readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {join,relative,resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
export const ORIGIN='https://homeinternetmatch.com';
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
// Copy short metadata strings out of the large HTML backing store. V8 substring views can otherwise retain entire pages.
const detach=s=>Buffer.from(s,'utf8').toString('utf8');
const decode=s=>s.replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&#x27;',"'");
const attrs=s=>Object.fromEntries([...s.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(m=>[m[1].toLowerCase(),decode(m[2]??m[3])]));
const canon=(origin,path)=>origin+(path==='/'?'/':path.replace(/\/+$/,'')+'/');
export function inspect(html){
 const head=html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1]??'';
 const tags=[...head.matchAll(/<(?:link|meta)\b[^>]*>/gi)].map(m=>attrs(m[0]));
 return {canonicals:tags.filter(t=>t.rel==='canonical').map(t=>t.href),robots:tags.filter(t=>t.name==='robots').map(t=>t.content),description:tags.filter(t=>t.name==='description').map(t=>t.content),title:decode(head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim()??''),redirect:tags.some(t=>t['http-equiv']?.toLowerCase()==='refresh')};
}
export function audit({pages,eligibility,origin=ORIGIN,preview=true}){
 const wanted=new Map(eligibility.map(x=>[canon(origin,x.path),x]));
 if(wanted.size!==eligibility.length)throw Error('Duplicate eligibility path');
 const seen=new Set(),errors=[],entries=[],counts={rendered:0,eligible:0,excluded:0,redirects:0,notFound:0},titles=new Map(),descriptions=new Map();
 for(const {path,html} of pages){
  counts.rendered++;
  const url=canon(origin,path),v=inspect(html);
  if(seen.has(url))errors.push({path,error:'duplicate emitted route'});
  seen.add(url);
  if(path==='/404'){counts.notFound++;continue;}
  if(v.redirect){counts.redirects++;if(wanted.has(url))errors.push({path,error:'eligible route is a redirect'});continue;}
  if(v.canonicals.length!==1||v.canonicals[0]!==url)errors.push({path,error:'canonical mismatch'});
  if(!v.title||v.description.length!==1||!v.description[0]?.trim())errors.push({path,error:'missing/conflicting metadata'});
  const selected=wanted.get(url);
  const expected=preview?'noindex, nofollow':selected?'index, follow':'noindex, follow';
  if(v.robots.length!==1||v.robots[0]!==expected)errors.push({path,error:'robots mismatch'});
  if(!selected){counts.excluded++;continue;}
  if(!/^[a-z][a-z0-9-]*$/.test(selected.family))errors.push({path,error:'invalid family'});
  entries.push({url,family:selected.family});counts.eligible++;
  for(const [map,k] of [[titles,v.title],[descriptions,v.description[0]]]){if(!k)continue;const key=detach(k);const row=map.get(key)??{count:0,examples:[]};row.count++;if(row.examples.length<5)row.examples.push(path);map.set(key,row);}
 }
 for(const [url,row] of wanted)if(!seen.has(url))errors.push({path:row.path,error:'eligible route was not emitted'});
 const duplicates=map=>[...map].filter(([,r])=>r.count>1).map(([text,row])=>({text,...row})).sort((a,b)=>b.count-a.count);
 return {counts,errors,entries,duplicateTitles:duplicates(titles),duplicateDescriptions:duplicates(descriptions)};
}
export function planParts(entries,origin=ORIGIN){
 const groups=new Map(),seen=new Set();
 for(const {url,family} of entries){const u=new URL(url);if(u.origin!==origin||u.search||u.hash||!u.pathname.endsWith('/')||seen.has(url)||! /^[a-z][a-z0-9-]*$/.test(family))throw Error('Invalid sitemap URL or family: '+url);seen.add(url);const g=groups.get(family)??[];g.push(url);groups.set(family,g);}
 const parts=[];
 for(const [family,urls] of [...groups].sort(([a],[b])=>a.localeCompare(b))){urls.sort();for(let i=0;i<urls.length;i+=10000){const file='sitemap-'+family+(urls.length>10000?'-'+(1+i/10000):'')+'.xml';const chunk=urls.slice(i,i+10000);parts.push({file,urls:chunk,xml:'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+chunk.map(u=>'<url><loc>'+esc(u)+'</loc></url>').join('')+'</urlset>'});}}
 return {parts,index:'<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+parts.map(p=>'<sitemap><loc>'+esc(origin+'/'+p.file)+'</loc></sitemap>').join('')+'</sitemapindex>'};
}
export function* walkPages(root,dir=root){for(const e of readdirSync(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())yield* walkPages(root,p);else if(e.name==='index.html'||(dir===root&&e.name==='404.html'))yield {path:e.name==='404.html'?'/404':'/'+relative(root,dir).split(sep).join('/'),html:readFileSync(p,'utf8')};}}
export function draftPublication({dist,eligibility,out}){
 const root=resolve(dist),dest=resolve(out);
 if(dest===root||dest.startsWith(root+sep)||root.startsWith(dest+sep))throw Error('Draft evidence must be separate from build output');
 if(existsSync(dest)&&readdirSync(dest).length)throw Error('Use a new empty evidence directory');
 const report=audit({pages:walkPages(root),eligibility});
 mkdirSync(dest,{recursive:true});writeFileSync(join(dest,'audit.json'),JSON.stringify({...report,entries:undefined},null,2));
 if(report.errors.length)throw Error(JSON.stringify(report.errors.slice(0,20)));
 const plan=planParts(report.entries);
 for(const p of plan.parts)writeFileSync(join(dest,p.file),p.xml);
 writeFileSync(join(dest,'sitemap.xml'),plan.index);
 writeFileSync(join(dest,'inventory.json'),JSON.stringify({draftOnly:true,counts:report.counts,parts:plan.parts.map(p=>({file:p.file,count:p.urls.length})),urls:report.entries},null,2));
 return report.counts;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const [dist,eligibilityFile,out]=process.argv.slice(2);if(!dist||!eligibilityFile||!out)throw Error('Usage: node scripts/him-publication-draft.mjs DIST REVIEWED_ELIGIBILITY_JSON EVIDENCE_DIR');
 const eligibility=JSON.parse(readFileSync(eligibilityFile,'utf8'));console.log(JSON.stringify(draftPublication({dist,eligibility,out})));
}
