/** Select real, published routes for integrated browser review. Never invent URLs. */
import { listSeoDispositions } from '../src/lib/seo-publication.mjs';
import { readdirSync,readFileSync } from 'node:fs';
export function renderPlan(){
 const decisions=listSeoDispositions().filter(x=>['INDEX','NOINDEX_FOLLOW'].includes(x.decision));
 const byFamily=new Map();for(const r of decisions){const group=byFamily.get(r.family)||[];group.push(r);byFamily.set(r.family,group);}
 const allFamilies=new Set(['support','blog','blog-category','internet-type','audience','deals-provider','speedtest-provider','switch-provider']);
 const preferred=['/internet-providers/ohio','/internet-providers/cincinnati-oh','/internet-providers/zip/45240','/internet-providers/zip/01002','/provider/frontier','/provider/tmobile-fiber','/provider/starlink','/compare/frontier-vs-spectrum','/provider/spectrum/ohio','/provider/spectrum/cincinnati-oh'];
 const marketDir='public/data/markets';
 for(const file of readdirSync(marketDir).filter(f=>/^geography-\d{3}\.json$/.test(f)).sort()){const d=JSON.parse(readFileSync(marketDir+'/'+file,'utf8'));const match=Object.entries(d.preferred||{}).find(([zip,id])=>d.places[id]?.[2]==='neighborhood');if(match){preferred.push(d.places[match[1]][0]);break;}}
 const selected=new Map();for(const [family,items] of byFamily){const wanted=allFamilies.has(family)?items:[items[0],items[Math.floor(items.length/2)],items.at(-1),...items.filter(x=>preferred.includes(x.path))];for(const r of wanted)selected.set(r.path,r);}
 const routes=[...selected.values()].sort((a,b)=>a.path.localeCompare(b.path));
 // Every non-parameterized Astro route has either a browser case or a declared redirect.
 const staticTemplates=[];function walk(dir,prefix=''){for(const e of readdirSync(dir,{withFileTypes:true})){if(e.isDirectory())walk(dir+'/'+e.name,prefix+'/'+e.name);else if(e.name.endsWith('.astro')&&!e.name.includes('[')&&!prefix.includes('[')){const name=e.name.slice(0,-6);staticTemplates.push((prefix+(name==='index'?'':'/'+name))||'/');}}}walk('src/pages');
 const redirects=listSeoDispositions().filter(x=>x.decision==='REDIRECT');const covered=new Set([...selected.keys(),...redirects.map(x=>x.path)]);const missing=staticTemplates.filter(p=>!covered.has(p));if(missing.length)throw Error('Static templates lack a render case: '+missing.join(', '));
 return {routes,redirects,staticTemplates:staticTemplates.sort(),families:Object.fromEntries([...byFamily].map(([k,v])=>[k,{total:v.length,sampled:routes.filter(r=>r.family===k).length}]))};
}
if(process.argv[1]&&new URL(import.meta.url).pathname===process.argv[1])console.log(JSON.stringify(renderPlan(),null,2));
