#!/usr/bin/env python3
"""Strict rendered-navigation QA. pip install lxml, then run after a clean Astro build.
Validates static anchors (including relative and same-origin URLs), fragments, local assets,
form actions, labels and ID references. It does not assert that external websites or JS
handlers work; the Playwright suite handles interactions. No external network access.
For debugging only, --overlay-dir accepts actual dev-compiled replacement documents.
That mode requires --dev-origin and checks development assets separately over local HTTP.
"""
import argparse, collections, functools, json, os, sys, time
from pathlib import Path
from urllib.parse import urlsplit,urljoin,unquote
from urllib.request import urlopen
from lxml import html
SITE='https://internet-4-all.com'

def audit(root,overlay_dir=None,dev_origin=None):
    valid=set();pages={};issues={};ids={};fragments=collections.defaultdict(set);counts=collections.Counter();external=collections.Counter();dev_assets=set();start=time.monotonic()
    for directory,_,names in os.walk(root):
        for name in names:
            f=Path(directory)/name;rel='/'+f.relative_to(root).as_posix();valid.add(rel)
            if name=='index.html':pages[rel[:-11].rstrip('/') or '/']=f
            elif name.endswith('.html'):pages[rel]=f
    if not pages:raise ValueError('No built HTML pages')
    valid.update(pages)
    if '/404.html' in valid:valid.add('/404')
    def flag(kind,key,origin,count=1):
        key=str(key)
        row=issues.setdefault(kind,{}).setdefault(key,{'count':0,'origins':[]});row['count']+=count
        if len(row['origins'])<5 and origin not in row['origins']:row['origins'].append(origin)
    @functools.lru_cache(maxsize=250000)
    def resolve(value,base=''):
        if value.startswith(('data:','mailto:','tel:','blob:')):return ('skip','','')
        if value.lower().startswith('javascript:'):return ('javascript',value,'')
        try:u=urlsplit(value if value.startswith('/') and not value.startswith('//') else urljoin(SITE+base+'/',value))
        except ValueError:return ('invalid',value,'')
        if u.netloc and u.netloc not in ('internet-4-all.com','www.internet-4-all.com'):return ('external',u.netloc,'')
        return ('local',unquote(u.path).rstrip('/') or '/',unquote(u.fragment))
    for n,(origin,file) in enumerate(pages.items(),1):
        overlay=overlay_dir/(origin.strip('/').replace('/','__')+'.html') if overlay_dir else None
        refreshed=bool(overlay and overlay.is_file());doc=html.parse(str(overlay if refreshed else file));current_ids=collections.Counter(doc.xpath('//@id',smart_strings=False));ids[origin]=set(current_ids)|set(doc.xpath('//a[@name]/@name',smart_strings=False))
        for ident,c in current_ids.items():
            if c>1:flag('duplicate_id',ident,origin,c-1)
        def check(value,kind):
            value=str(value) # detach lxml smart strings before caching or storing
            counts[kind]+=1
            if not value or value=='#':
                if kind=='anchor':flag('empty_anchor',value,origin)
                return
            if value.startswith('#'):
                if kind=='anchor' and unquote(value[1:]) not in ids[origin]:flag('missing_fragment',origin+value,origin)
                return
            t,d,f=resolve(value,origin if not value.startswith(('/','http:','https:')) else '')
            if t=='external':external[(kind,d)]+=1;return
            if t in ('invalid','javascript'):flag(t+'_url',d,origin);return
            if t!='local':return
            if refreshed and kind=='asset' and d.startswith(('/src/','/@vite/','/@fs/','/node_modules/')):
                dev_assets.add(value);return
            if d not in valid:flag('missing_'+kind,d,origin)
            if kind=='anchor' and f and d in pages:fragments[(d,f)].add(origin)
        for v in doc.xpath('//a[@href]/@href | //area[@href]/@href'):check(v,'anchor')
        for v in doc.xpath('//img/@src | //script/@src | //source/@src | //iframe/@src | //video/@src | //audio/@src | //video/@poster'):check(v,'asset')
        for el in doc.xpath('//link[@href]'):
            rel=(el.get('rel') or '').lower().split()
            if set(rel)&{'stylesheet','icon','apple-touch-icon','manifest','preload','modulepreload','mask-icon'}:check(el.get('href'),'asset')
        for v in doc.xpath('//img/@srcset | //source/@srcset'):
            if not v.startswith('data:'):
                for item in v.split(','):
                    if item.strip():check(item.strip().split()[0],'asset')
        for v in doc.xpath('//form[@action]/@action'):check(v,'form_action')
        for label in doc.xpath('//label[@for]/@for'):
            counts['label_target']+=1
            if label not in ids[origin]:flag('missing_label_target',label,origin)
        for el in doc.xpath('//*[@aria-controls or @aria-labelledby or @aria-describedby]'):
            for attr in ('aria-controls','aria-labelledby','aria-describedby'):
                for target in (el.get(attr) or '').split():
                    counts['aria_target']+=1
                    if target not in ids[origin]:flag('missing_'+attr,target,origin)
        if n%5000==0:print(f'Checked {n} pages ({time.monotonic()-start:.1f}s)',file=sys.stderr,flush=True)
    for (d,f),origins in fragments.items():
        if f not in ids[d] and not f.startswith(':~:text='):
            for origin in list(origins)[:5]:flag('missing_fragment',d+'#'+f,origin)
    for asset in sorted(dev_assets):
        try:
            if not dev_origin:raise ValueError('No dev server specified')
            with urlopen(urljoin(dev_origin,asset),timeout=10) as response:
                if response.status!=200:raise ValueError('HTTP '+str(response.status))
        except Exception as exc:flag('missing_dev_asset',asset,str(exc))
    return {'pages':len(pages),'counts':dict(counts),'cross_page_fragments':len(fragments),'development_assets_checked':len(dev_assets),'issues':issues,'external_domains':[{'kind':kind,'host':host,'count':count} for (kind,host),count in external.most_common()],'seconds':round(time.monotonic()-start,2),'scope':'actual built HTML; optional dev-compiler overlays, not an integrated browser crawl'}

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--dist',type=Path,default=Path('dist'));parser.add_argument('--overlay-dir',type=Path);parser.add_argument('--dev-origin');parser.add_argument('--out',type=Path);a=parser.parse_args();r=audit(a.dist.resolve(),a.overlay_dir,a.dev_origin);s=json.dumps(r,indent=2);print(s)
    if a.out:a.out.write_text(s+'\n')
    sys.exit(1 if any(r['issues'].values()) else 0)
