import fs from 'node:fs';
import {getNationalAdvertisedMarket} from '../src/lib/commercial-market.mjs';
import {supplementalOffers} from '../src/lib/supplemental-catalog.mjs';
import {getSeoDisposition} from '../src/lib/seo-publication.mjs';
import {articleShoppingTargets} from '../src/lib/him-editorial-shopping.mjs';
const market=new Map([...getNationalAdvertisedMarket(),...supplementalOffers()].map(p=>[p.slug,p]));
const normalize=s=>s.trim().toLowerCase().replace(/\s+/g,' ');
const rows=[],articles=[];
for(const f of fs.readdirSync('src/content/blog').filter(f=>f.endsWith('.md'))){
 const slug=f.slice(0,-3),raw=fs.readFileSync('src/content/blog/'+f,'utf8'),target=articleShoppingTargets[slug];
 if(!target||!['INDEX','NOINDEX_FOLLOW'].includes(getSeoDisposition(target[0])?.decision))throw Error('Invalid CTA '+slug);
 const start=rows.length;
 for(const [i,line] of raw.split('\n').entries()){
  if(!line.startsWith('|'))continue;
  const cells=line.split('|').slice(1,-1).map(s=>s.trim());
  const brand=cells[0]?.match(/\]\(\/provider\/([a-z0-9-]+)\/?\)/);
  const rate=cells[2]?.match(/^\$([\d,.]+)(?:\/mo)?$/);
  if(!brand||!rate)continue;
  const provider=market.get(brand[1]),name=cells[1],price=Number(rate[1].replace(/,/g,''));
  const exact=provider?.offers.filter(o=>normalize(o.name)===normalize(name))||[];
  const match=exact.find(o=>o.monthlyPrice===price);
  rows.push({slug,line:i+1,provider:brand[1],name,price,status:match?'MATCH':exact.length?'RATE_MISMATCH':'PLAN_REVIEW',listedRates:exact.map(o=>o.monthlyPrice)});
 }
 articles.push({slug,target:target[0],linkedPlanPriceRows:rows.length-start,monetaryMentions:(raw.match(/\$\d+(?:\.\d+)?/g)||[]).length,sourceDate:raw.match(/(?:research(?:ed)?|Pricing|research)[: ]+November[^.\n]*/i)?.[0]||null});
}
const status={};for(const r of rows)status[r.status]=(status[r.status]||0)+1;
const issues=rows.filter(r=>r.status!=='MATCH'),summary={articles:articles.length,linkedPlanPriceRows:rows.length,status,issues,scope:'Exact linked Markdown plan/price table rows only; prose, historical examples and promotions require separate review'};
fs.mkdirSync('evidence/editorial',{recursive:true});for(const [name,data] of Object.entries({summary,rows,articles}))fs.writeFileSync('evidence/editorial/'+name+'.json',JSON.stringify(data,null,2));console.log(JSON.stringify(summary,null,2));
