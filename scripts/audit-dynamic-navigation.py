#!/usr/bin/env python3
"""Verify every browser-generated ZIP/name/guide link and map choice after build."""
import argparse, collections, json, sys
from pathlib import Path
from xml.etree import ElementTree as ET

def audit(root):
    m=root/'data/markets';issues=[];n=collections.Counter();zips=set()
    def route(path):return (root/path.strip('/')/'index.html').is_file()
    def issue(file,kind,*values):issues.append([file,kind,*values])
    for p in sorted(m.glob('zip-*.json')):
        d=json.loads(p.read_text());zips.update(d['rows']);n['zip_shards']+=1;n['zip_records']+=len(d['rows'])
        for v in d['providers']:
            if not (root/v['logo'].lstrip('/')).is_file():issue(p.name,'logo',v['logo'])
            if not route('/provider/'+v['slug']):issue(p.name,'provider',v['slug'])
    if not zips:issue(str(m),'missing ZIP data')
    for p in sorted(m.glob('geography-*.json')):
        d=json.loads(p.read_text());n['geographic_shards']+=1
        for path,label,family in d['places']:
            n['guide_targets']+=1
            if not route(path):issue(p.name,'geography',path)
        for z,idx in d['rows'].items():
            n['geographic_associations']+=len(idx)
            if z not in zips or any(not isinstance(i,int) or not 0<=i<len(d['places']) for i in idx):issue(p.name,'row',z)
            if z in d.get('preferred',{}) and d['preferred'][z] not in idx:issue(p.name,'preferred',z)
    for p in sorted(m.glob('name-*.json')):
        d=json.loads(p.read_text());n['name_shards']+=1
        for name,state,zz,*g in d:
            n['name_records']+=1
            for z in zz:
                n['name_zip_links']+=1
                if z not in zips:issue(p.name,'unknown name zip',name,z)
            for path,family,label,gz in (g[0] if g else []):
                n['name_guide_links']+=1
                if not route(path):issue(p.name,'name guide',path)
                if any(z not in zips or z not in zz for z in gz):issue(p.name,'guide zip mismatch',path,gz)
    providers=['tmobile-fiber','frontier','kinetic','att-fiber','brightspeed','verizon-fios','spectrum','optimum','xfinity'];states='AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split()
    for provider in providers:
        for state in ['']+states:
            p=root/'maps/markets'/f'{provider}{"-"+state if state else ""}.svg';n['map_selections']+=1
            try:ET.parse(p)
            except Exception as e:issue(str(p),'map',str(e))
    return {'counts':dict(n),'issues':issues}

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--dist',type=Path,default=Path('dist'));parser.add_argument('--out',type=Path);args=parser.parse_args();r=audit(args.dist);s=json.dumps(r,indent=2);print(s)
    if args.out:args.out.write_text(s+'\n')
    sys.exit(1 if r['issues'] else 0)
