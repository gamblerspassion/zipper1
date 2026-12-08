#!/usr/bin/env python3
"""Validate actual generated HTML absolute-path anchor destinations against static output.
Run after Astro postbuild. No network requests, no deploy, no customer data.
"""
from pathlib import Path
from urllib.parse import urlsplit, unquote
from html import unescape
import argparse, json, os, re, sys

def audit(root):
    files=[]; valid=set()
    for directory, _, names in os.walk(root):
        for name in names:
            p=Path(directory)/name
            rel='/'+p.relative_to(root).as_posix();valid.add(rel.rstrip('/'))
            if name=='index.html':
                files.append(p);valid.add(rel[:-11].rstrip('/') or '/')
            elif name=='404.html' and p.parent==root:
                files.append(p);valid.add('/404')
    if not files:raise ValueError('No compiled HTML found')
    pat=re.compile(rb'<a\s[^>]*?\bhref\s*=\s*(?:"([^"]*)"|\'([^\']*)\')',re.I)
    targets=set();broken={};count=0
    for p in files:
        page='/404' if p.name=='404.html' else '/'+p.parent.relative_to(root).as_posix().strip('.')
        for match in pat.finditer(p.read_bytes()):
            h=unescape((match[1] if match[1] is not None else match[2]).decode('utf-8','replace'))
            if not h.startswith('/') or h.startswith('//'):continue
            target=unquote(urlsplit(h).path).rstrip('/') or '/';count+=1;targets.add(target)
            if target not in valid:
                row=broken.setdefault(target,{'count':0,'sampleOrigins':[]});row['count']+=1
                if len(row['sampleOrigins'])<5 and page not in row['sampleOrigins']:row['sampleOrigins'].append(page)
    return {'pages':len(files),'internalLinkOccurrences':count,'uniqueLinkTargets':len(targets),'missingCount':len(broken),'missingLinkTargets':broken}

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--dist',type=Path,default=Path('dist'));parser.add_argument('--out',type=Path);args=parser.parse_args();report=audit(args.dist.resolve());text=json.dumps(report,indent=2);print(text)
    if args.out:args.out.write_text(text+'\n')
    sys.exit(1 if report['missingCount'] else 0)
