#!/usr/bin/env python3
"""Audit compiled HTML, not a proposed route inventory. Preview noindex is intentional.
Query actions are tracked separately from canonical discovery; no external requests.
"""
import argparse, csv, gzip, json
from array import array
from collections import Counter, defaultdict, deque
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, urljoin, unquote

ORIGIN='https://homeinternetmatch.com'
VOID=set('area base br col embed hr img input link meta param source track wbr'.split())
def norm(path):
    p=unquote(path)
    if p.endswith('/index.html'): p=p[:-10]
    return p.rstrip('/') or '/'
class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack=[]; self.anchors=[]; self.ids=set(); self.canonical=None
    def handle_starttag(self,tag,attrs):
        a=dict(attrs); cls=a.get('class') or ''; ident=a.get('id') or ''
        if ident:self.ids.add(ident)
        if tag=='a' and a.get('name'):self.ids.add(a['name'])
        if tag=='link' and 'canonical' in (a.get('rel') or '').split():self.canonical=a.get('href')
        if tag=='a' and a.get('href'):
            context={kind for _,kind in self.stack if kind}
            placement=next((p for p in ('header','footer','breadcrumb','navigation','directory','body') if p in context),'other')
            action=any(k.startswith('data-signup') or k in ('data-shop-internet','data-open-modal','data-direct-order','data-provider-handoff') for k in a) or a['href']=='#get-connected'
            self.anchors.append((a['href'],placement,action))
        kind=('header' if tag=='header' or 'mobile-drawer' in cls else 'footer' if tag=='footer' else
              'breadcrumb' if 'breadcrumb' in cls.lower() else 'directory' if any(x in cls for x in ('directory','states-grid','market-links','area-links')) else
              'navigation' if tag=='nav' else 'body' if tag=='main' else '')
        if tag not in VOID:self.stack.append((tag,kind))
    def handle_startendtag(self,tag,attrs):
        self.handle_starttag(tag,attrs)
        if tag not in VOID:self.handle_endtag(tag)
    def handle_endtag(self,tag):
        for i in range(len(self.stack)-1,-1,-1):
            if self.stack[i][0]==tag:
                del self.stack[i:];break

def audit(dist,registry,out):
    out.mkdir(parents=True,exist_ok=True)
    records={norm(r['path']):r for r in json.loads(registry.read_text())}
    pages={norm('/'+p.relative_to(dist).as_posix()):p for p in dist.rglob('index.html')}
    if (dist/'404.html').is_file():pages['/404']=dist/'404.html'
    if '/' not in pages:raise ValueError('Missing compiled homepage')
    names=sorted(pages); indices={p:i for i,p in enumerate(names)}
    eligible={p for p,r in records.items() if r['decision']=='INDEX'}
    graph=[array('I') for _ in names]; inbound=Counter(); contextual=Counter()
    ids={}; pending=defaultdict(set); failures=Counter(); examples=defaultdict(list); counts=Counter()
    def family(p):return records.get(p,{}).get('family','unclassified')
    def error(kind,source,target):
        failures[kind]+=1
        if len(examples[kind])<30:examples[kind].append([source,target])
    with gzip.open(out/'edges.tsv.gz','wt',encoding='utf-8',newline='') as f:
        writer=csv.writer(f,delimiter='\t');writer.writerow(['source','sourceFamily','target','targetFamily','placement','kind','targetDecision','query','fragment'])
        for source,p in pages.items():
            parser=Page();parser.feed(p.read_text(encoding='utf-8',errors='replace'));parser.close()
            ids[source]=parser.ids
            if source in eligible:
                canonical=urlsplit(parser.canonical or '')
                if canonical.netloc!='homeinternetmatch.com' or canonical.scheme!='https' or norm(canonical.path)!=source:error('eligible_canonical_mismatch',source,parser.canonical)
            destinations=set(); body=set(); written=set()
            base=ORIGIN+(source if source=='/' else source+'/')
            for raw,placement,action in parser.anchors:
                counts['anchorOccurrences']+=1
                try:u=urlsplit(urljoin(base,raw))
                except ValueError:error('invalid_url',source,raw);continue
                if u.scheme not in ('https','http') or u.netloc.lower()!='homeinternetmatch.com':
                    counts['externalOrNonHttp']+=1;continue
                target=norm(u.path)
                decision=records.get(target,{}).get('decision','UNCLASSIFIED')
                kind='action' if action else 'query' if u.query else 'fragment' if u.fragment else 'canonical'
                counts[kind]+=1
                key=(target,placement,kind,u.query,u.fragment)
                if key not in written:
                    writer.writerow([source,family(source),target,family(target),placement,kind,decision,u.query,u.fragment]);written.add(key)
                if target not in pages:
                    if not (dist/u.path.lstrip('/')).is_file():error('missing_target',source,raw)
                    continue
                if decision=='REDIRECT':error('redirect_target',source,target)
                if u.fragment and not action:pending[target].add((source,unquote(u.fragment)))
                if kind in ('action','query') or target==source or decision=='REDIRECT':continue
                destinations.add(target)
                if placement=='body':body.add(target)
            graph[indices[source]].extend(indices[t] for t in sorted(destinations))
            inbound.update(destinations);contextual.update(body)
    for target,refs in pending.items():
        for source,fragment in refs:
            if fragment not in ids[target]:error('missing_fragment',source,target+'#'+fragment)
    depth={indices['/']:0};q=deque(depth)
    while q:
        i=q.popleft()
        for j in graph[i]:
            if j not in depth:depth[j]=depth[i]+1;q.append(j)
    families=defaultdict(Counter)
    with gzip.open(out/'pages.tsv.gz','wt',encoding='utf-8',newline='') as f:
        writer=csv.writer(f,delimiter='\t');writer.writerow(['path','family','decision','depth','inboundSources','bodyInboundSources','outboundTargets'])
        for p in names:
            d=depth.get(indices[p]);b=family(p);decision=records.get(p,{}).get('decision','UNCLASSIFIED');idx=p in eligible
            writer.writerow([p,b,decision,d,inbound[p],contextual[p],len(graph[indices[p]])])
            row=families[b];row['rendered']+=1;row['eligible']+=idx;row['reachable']+=d is not None
            if idx:
                row['eligibleUnreachable']+=d is None
                row['eligibleNoInbound']+=p!='/' and inbound[p]==0
                row['eligibleNoBodyInbound']+=p!='/' and contextual[p]==0
                row['eligibleDeeperThan4']+=d is not None and d>4
    report={'pages':len(pages),'eligible':len(eligible),'eligibleMissing':sorted(eligible-pages.keys()),'uniqueDiscoveryEdges':sum(map(len,graph)),'reachable':len(depth),'depthHistogram':dict(sorted(Counter(depth.values()).items())),'eligibleUnreachable':sum(p not in indices or indices[p] not in depth for p in eligible),'eligibleNoInbound':sum(p!='/' and inbound[p]==0 for p in eligible),'counts':dict(counts),'errors':dict(failures),'errorExamples':dict(examples),'families':families,'notes':['INDEX is provisional eligibility, not live index status.','Query-only and action links excluded from discovery BFS; normal HTML anchors with fragments retain page discovery.','Body classification is structural, not proof of contextual relevance. ZIP/provider semantic verification remains a separate gate.']}
    (out/'summary.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps({k:v for k,v in report.items() if k not in ('eligibleMissing','errorExamples')},indent=2))
    return report

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--dist',type=Path,default=Path('dist'));p.add_argument('--registry',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args();audit(a.dist,a.registry,a.out)
