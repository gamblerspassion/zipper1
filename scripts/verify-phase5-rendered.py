#!/usr/bin/env python3
"""Integrated browser gate: uses the real Astro dist, never reconstructed HTML.
Run from the repository root after npm run build, with Python Playwright installed.
Never submits lead forms or contacts external sites; all non-local requests are blocked.
"""
import argparse, functools, http.server, json, re, subprocess, threading
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]

def plan():
    return json.loads(subprocess.check_output(['node','scripts/phase5-render-plan.mjs'],cwd=ROOT,text=True))

class StaticHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
    def do_POST(self): self.send_error(405,'Read-only validation server')
    def do_GET(self):
        # Astro emits a standalone 404 page.
        if urlsplit(self.path).path.rstrip('/')=='/404' and (Path(self.directory)/'404.html').is_file(): self.path='/404.html'
        return super().do_GET()

def expected_zip_url(dist, zip):
    """Resolve the same generated shard as the customer-facing search."""
    f=dist/'data/markets'/('geography-'+zip[:3]+'.json')
    if f.is_file():
        data=json.loads(f.read_text()); idx=data.get('preferred',{}).get(zip)
        if isinstance(idx,int) and idx in data['rows'].get(zip,[]):
            path,label,family=data['places'][idx]
            if family in ('city','neighborhood','zip'): return path+'/?zip='+zip
    return '/zip-results/?zip='+zip

def main():
    ap=argparse.ArgumentParser();ap.add_argument('--dist',type=Path,default=ROOT/'dist');ap.add_argument('--out',type=Path,default=ROOT/'phase5-rendered-evidence');ap.add_argument('--widths',default='320,390,768,1440');ap.add_argument('--smoke',action='store_true');ap.add_argument('--chromium',default=None);ap.add_argument('--screenshots',action='store_true');args=ap.parse_args()
    dist=args.dist.resolve();out=args.out.resolve();out.mkdir(parents=True,exist_ok=True)
    if not (dist/'index.html').is_file() or not (dist/'zip-results/index.html').is_file(): raise SystemExit('BLOCKED: complete Astro dist is missing; no rendered tests executed.')
    p=plan();routes=p['routes'];widths=[int(w) for w in args.widths.split(',')];
    if args.smoke:
        wanted={'/','/providers','/zip-results','/check-availability','/speed-test','/bill-analyzer','/quiz','/internet-providers/ohio','/internet-providers/cincinnati-oh','/internet-providers/zip/01002','/provider/frontier','/deals','/compare','/blog','/404'}
        routes=[r for r in routes if r['path'] in wanted]
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(StaticHandler,directory=str(dist)));threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}'
    report={'dist':str(dist),'scope':'actual compiled Astro pages, external network blocked; no lead submission','routes':len(routes),'widths':widths,'pages':[],'journeys':[],'redirects':[]}
    def persist(): (out/'report.json').write_text(json.dumps(report,indent=2)+'\n')
    for r in p['redirects']:
        f=dist/r['path'].strip('/')/'index.html'; html=f.read_text() if f.is_file() else ''; ok=bool(re.search(r'<meta\b[^>]*http-equiv=[\"\']refresh[\"\']',html,re.I)); report['redirects'].append({'path':r['path'],'pass':ok,'note':'Exact redirect target verified by the existing Astro postbuild publication validator.'})
    persist()
    try:
      with sync_playwright() as pw:
        browser=pw.chromium.launch(**({'executable_path':args.chromium} if args.chromium else {}),args=['--disable-dev-shm-usage'])
        def context(w):
            ctx=browser.new_context(viewport={'width':w,'height':900},reduced_motion='reduce',service_workers='block')
            # Do not leak form data, launch provider checkout, or send analytics during testing.
            def gate(route):
                req=route.request
                if req.method not in ('GET','HEAD') or not req.url.startswith(base+'/'): return route.abort()
                return route.continue_()
            ctx.route('**/*',gate);return ctx
        for w in widths:
          ctx=context(w)
          for r in routes:
            path=r['path'];page=ctx.new_page();errors=[];bad=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda res:bad.append({'status':res.status,'url':res.url}) if res.url.startswith(base+'/') and res.status>=400 and res.request.resource_type in ('script','stylesheet','document','image') else None)
            entry={'path':path,'family':r['family'],'width':w,'errors':errors,'failedAssets':bad}
            try:
                if path=='/zip-results': url=base+path+'/?zip=45240'
                else: url=base+(path if path=='/' else path+'/')
                response=page.goto(url,wait_until='domcontentloaded',timeout=30000);page.locator('body').wait_for();page.wait_for_timeout(150)
                if path=='/zip-results': page.locator('.ps-row').first.wait_for(timeout=15000)
                # Scroll visible sections to exercise responsive content and reveal/lazy-load behavior.
                page.evaluate('''async()=>{const step=Math.max(innerHeight,600);const h=document.documentElement.scrollHeight;for(let y=0;y<h;y+=step){scrollTo(0,y);await new Promise(r=>setTimeout(r,15));}scrollTo(0,0);}''');page.wait_for_timeout(150)
                metrics=page.evaluate('''()=>({overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),h1:[...document.querySelectorAll('h1')].filter(e=>e.getClientRects().length).map(e=>e.innerText.trim()),main:!!document.querySelector('main'),robots:document.querySelector('meta[name=robots]')?.content||'',canonical:document.querySelector('link[rel=canonical]')?.href||'',brokenImages:[...document.images].filter(e=>e.getClientRects().length&&e.complete&&e.naturalWidth===0&&!!e.getAttribute('src')&&new URL(e.src,location.href).origin===location.origin).map(e=>e.getAttribute('src')).slice(0,30),brokenFragments:[...new Set([...document.querySelectorAll('a[href^="#"]')].filter(e=>e.getClientRects().length&&e.getAttribute('href').length>1&&!document.getElementById(decodeURIComponent(e.getAttribute('href').slice(1)))).map(e=>e.getAttribute('href')))].slice(0,30)})''')
                entry.update(metrics);entry['status']=response.status if response else None
                entry['pass']=bool(response and response.ok and metrics['overflow']<=1 and len(metrics['h1'])==1 and metrics['main'] and metrics['robots']=='noindex, nofollow' and metrics['canonical'] and not errors and not bad and not metrics['brokenImages'] and not metrics['brokenFragments'])
                if args.screenshots or not entry['pass']:
                    page.screenshot(path=str(out/(f'{w}-'+(path.strip('/').replace('/','__') or 'home')+'.png')),full_page=False,timeout=15000)
            except Exception as exc: entry.update({'pass':False,'exception':str(exc)})
            report['pages'].append(entry);page.close();persist()
          ctx.close()
          # A fresh tab for a real, cross-page shopping journey. No order submission.
          ctx=context(w);page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));entry={'width':w,'errors':errors,'steps':[]}
          try:
            page.goto(base+'/',wait_until='domcontentloaded')
            if page.locator('.header-cta').is_visible():
                page.locator('.header-cta').click();page.locator('#shop-internet-dialog[open]').wait_for();page.locator('#shop-zip').fill('45240');page.locator('#shop-internet-dialog button[type=submit]').click()
            else:
                page.locator('#mobile-menu-btn').click();page.locator('#drawer-zip-input').fill('45240');page.locator('#drawer-zip-go').click()
            page.wait_for_url(base+expected_zip_url(dist,'45240'));page.locator('.ps-row').first.wait_for();entry['steps'].append('home to preferred geographic guide with exact ZIP offers')
            assert page.locator('[data-shop-location]').inner_text().strip()=='45240'
            page.locator('.ps-sort').select_option('price');prices=[float(x[1:].split('/')[0]) for x in page.locator('.ps-price-value').all_inner_texts() if x.startswith('$')];assert prices==sorted(prices);entry['steps'].append('sort prices')
            for btn in page.locator('.ps-tech-filter').all(): btn.click();assert btn.get_attribute('aria-pressed')=='true';assert page.locator('.ps-row').count()>0
            page.locator('.ps-tech-filter').first.click();entry['steps'].append('technology filters')
            card=page.locator('.ps-row').filter(has=page.locator('a[data-signup-plan][data-market-zip]')).first;a=card.locator('a[data-signup-plan][data-market-zip]').first
            if not a.is_visible():card.locator('.ps-view-plans').click()
            expected=a.get_attribute('data-signup-plan');provider=a.get_attribute('data-signup-provider');a.click();page.locator('#signup-modal.open').wait_for();assert page.locator('#su-zip').input_value()=='45240';assert page.locator('#su-provider').input_value()==provider;assert page.locator('#su-plan').input_value()==expected;entry['steps'].append('exact plan, provider and ZIP handoff; no submission');page.locator('#su-close').click()
            page.locator('[data-shop-location]').click();page.locator('#shop-zip').fill('01002');page.locator('#shop-internet-dialog button[type=submit]').click();page.wait_for_url(base+expected_zip_url(dist,'01002'));page.locator('.ps-row').first.wait_for();assert page.locator('[data-shop-location]').inner_text().strip()=='01002';entry['steps'].append('change ZIP')
            page.goto(base+'/check-availability/?zip=01002',wait_until='domcontentloaded');page.locator('#ps-results .ps-row').first.wait_for();page.locator('#ps-input').fill('45240');page.locator('#ps-form button[type=submit]').click();page.wait_for_function("new URLSearchParams(location.search).get('zip')==='45240' && document.querySelector('#ps-root').dataset.selectedZip==='45240'");assert page.locator('[data-shop-location]').inner_text().strip()=='45240';entry['steps'].append('address checker updates shopping location')
            page.goto(base+'/providers/',wait_until='domcontentloaded');assert page.locator('[data-shop-location]').inner_text().strip()=='45240';entry['steps'].append('ZIP persists across commercial pages')
            page.goto(base+'/zip-results/?zip=00000',wait_until='domcontentloaded');page.get_by_text('We couldn’t find that ZIP code.').wait_for();assert page.locator('.ps-row').count()==0;entry['steps'].append('unknown ZIP has no stale plans')
            entry['pass']=not errors
          except Exception as exc: entry.update({'pass':False,'exception':str(exc)})
          report['journeys'].append(entry);ctx.close();persist()
        browser.close()
    finally: server.shutdown()
    report['summary']={'pageChecks':len(report['pages']),'pagePass':sum(x['pass'] for x in report['pages']),'journeyChecks':len(report['journeys']),'journeyPass':sum(x['pass'] for x in report['journeys'])};persist();print(json.dumps(report['summary'],indent=2));return 0 if all(x['pass'] for x in report['pages']+report['journeys']+report['redirects']) else 1

if __name__=='__main__': raise SystemExit(main())
