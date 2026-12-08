"""Measure rendered title/description/H1 duplication, excluding shared shell and nonindex pages."""
import argparse,collections,json,pathlib,re
from html.parser import HTMLParser
class Meta(HTMLParser):
 def __init__(self):
  super().__init__(convert_charrefs=True);self.title=[];self.h1=[];self.in_title=False;self.in_h1=False;self.desc='';self.canonical='';self.h1count=0
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='title':self.in_title=True
  if tag=='h1':self.in_h1=True;self.h1count+=1
  if tag=='meta' and a.get('name','').lower()=='description':self.desc=a.get('content','')
  if tag=='link' and a.get('rel')=='canonical':self.canonical=a.get('href','')
 def handle_endtag(self,tag):
  if tag=='title':self.in_title=False
  if tag=='h1':self.in_h1=False
 def handle_data(self,data):
  if self.in_title:self.title.append(data)
  if self.in_h1:self.h1.append(data)
def clean(s):return re.sub(r'\s+',' ',s).strip()
p=argparse.ArgumentParser();p.add_argument('--dist',default='dist');p.add_argument('--registry',required=True);p.add_argument('--out',default='evidence/metadata');a=p.parse_args()
root=pathlib.Path(a.dist);out=pathlib.Path(a.out);out.mkdir(parents=True,exist_ok=True)
reg=json.loads(pathlib.Path(a.registry).read_text());data=[];missing=[]
for r in reg:
 if r['decision']!='INDEX':continue
 path=r['path'];f=root/path.strip('/')/'index.html'
 if not f.exists():missing.append(path);continue
 m=Meta();m.feed(f.read_text(encoding='utf-8'));data.append(dict(path=path,family=r['family'],title=clean(''.join(m.title)),description=clean(m.desc),h1=clean(' '.join(m.h1)),h1Count=m.h1count,canonical=m.canonical))
def duplicates(key):
 groups=collections.defaultdict(list)
 for r in data:groups[r[key].casefold()].append(r['path'])
 return [{'value':k,'paths':v} for k,v in groups.items() if k and len(v)>1]
d={k:duplicates(k) for k in ('title','description','h1')}
summary={'eligible':len(data)+len(missing),'parsed':len(data),'missing':missing,'duplicateGroups':{k:len(v) for k,v in d.items()},'pagesInDuplicateGroups':{k:sum(len(g['paths']) for g in v) for k,v in d.items()},'missingTitle':sum(not r['title'] for r in data),'missingDescription':sum(not r['description'] for r in data),'nonSingleH1':sum(r['h1Count']!=1 for r in data),'titleOver75':sum(len(r['title'])>75 for r in data),'descriptionOver165':sum(len(r['description'])>165 for r in data),'examples':{k:v[:5] for k,v in d.items()}}
for name,obj in [('summary',summary),('duplicates',d),('pages',data)]: (out/(name+'.json')).write_text(json.dumps(obj,ensure_ascii=False,indent=2))
print(json.dumps(summary,ensure_ascii=False,indent=2))
