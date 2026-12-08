/** Home Internet Match search copy: shopping intent, truthful offers, exact geography. Build-only. */
import {readFileSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {getRouteRecord} from './geographic-routes.mjs';
import {getTemplateMarket} from './template-market.mjs';
import {getNationalAdvertisedMarket} from './commercial-market.mjs';
import {supplementalLocalContext,getSupplementalExpansionFamily,expansionStateDirectory} from './supplemental-local.mjs';
import {historicalEditorialGuide} from './historical-editorial-guides.mjs';
import {historicalLocationGuide} from './historical-location-guides.mjs';
import {getSeoDisposition,normalizePath} from './seo-publication.mjs';
import {supplementalOffers} from './supplemental-catalog.mjs';
import {getSupplementalMarket} from './supplemental-market.mjs';
import {metroNetLegacyPlans} from './metronet-legacy.mjs';
const wired=getNationalAdvertisedMarket();
const providers=new Map([...wired,...supplementalOffers()].map(x=>[x.slug,x]));
const label=s=>s.split('-').map(w=>w? w[0].toUpperCase()+w.slice(1):'').join(' ');
const price=p=>Number.isFinite(p?.startingPrice)&&p.startingPrice>0?'$'+p.startingPrice.toFixed(2).replace(/\.00$/,'')+'/mo':null;
const desc=(...sentences)=>sentences.filter(Boolean).join(' ');
const meta=(title,description)=>({title,description});
const staticPages={
 '/': ['Shop Home Internet Plans Near You | Home Internet Match','Find a better home internet plan. Compare prices and speeds from fiber, cable, 5G and satellite providers, then check your ZIP to get connected.'],
 '/providers':['Compare Internet Providers & Home Internet Plans','Shop plans from our internet provider network. Compare monthly rates, speed tiers and connection types before choosing service for your home.'],
 '/internet-providers':['Internet Providers by City, State & ZIP Code','Find your local internet shopping guide. Browse by state, city or ZIP code to compare provider plans and narrow your choices for your home.'],
 '/check-availability':['Check Internet Availability by ZIP Code','Enter your ZIP to compare home internet options, advertised rates and available connection types. Request help checking service at your address.'],
 '/get-connected':['Get Connected | Request Home Internet Service','Choose your internet provider and plan, enter your service address and submit a request. Get help confirming the offer and installation timing.'],
 '/deals':['Home Internet Deals & Plan Offers','Explore advertised internet offers, monthly rates and plan benefits. Compare participating fiber and cable providers before choosing a package.'],
 '/compare':['Compare Internet Plans Side by Side','Compare home internet providers by price, speed, connection type and service terms. Narrow your choices before checking your address.'],
 '/cheap-internet':['Cheap Internet Plans & Affordable Home Wi-Fi','Shop lower-cost home internet options and compare entry-level speeds, monthly charges and payment terms. Find a package that fits your budget.'],
 '/affordable-internet':['Affordable Home Internet | Shop on a Budget','Explore home internet options for a smaller monthly bill. Compare entry-level plans, payment discounts and eligibility-based assistance.'],
 '/best-internet':['Choose the Right Home Internet Plan','Compare internet options for streaming, working from home and busy households. Check prices and speed tiers before selecting a plan.'],
 '/fastest-internet':['High-Speed Internet Plans | Compare Gigabit Options','Explore gigabit and multi-gig home internet plans. Compare advertised speeds, monthly costs and the connection options for your service address.'],
 '/high-speed-internet':['High-Speed Home Internet | Plans & Speeds','Shop faster internet for streaming, video calls and connected devices. Compare fiber and cable plan options and check service in your ZIP.'],
 '/home-internet':['Home Internet Plans | Shop Fiber, Cable & More','Find internet for your household, whether you are moving, switching providers or upgrading. Compare monthly rates and request service.'],
 '/broadband-internet':['Broadband Internet Plans & Connection Types','Learn how broadband reaches your home and compare fiber, cable and other connection types. Explore speed tiers and monthly plan prices.'],
 '/internet-types':['Internet Types Compared | Fiber, Cable, 5G & More','Learn the differences between home internet connections, including speed, equipment and installation. Compare the right technology for your home.'],
 '/wireless-internet':['Wireless Home Internet | Compare 5G & Satellite','Explore T-Mobile Home Internet, AT&T Internet Air and Starlink. Compare monthly plans and equipment for a home without a wired connection.'],
 '/internet-for':['Home Internet for Your Household | Find a Plan','Compare internet options for renters, families, students, seniors and people working from home. Choose speeds and costs for your needs.'],
 '/low-income-internet':['Low-Income Internet | Assistance & Affordable Plans','Learn about internet assistance eligibility and affordable home internet options. Compare lower-cost plans and check application requirements.'],
 '/no-contract-internet':['No-Contract Internet Plans | Flexible Home Service','Compare home internet plans without annual commitments. Review monthly prices, cancellation terms and equipment requirements before switching.'],
 '/movers':['Moving? Set Up Internet at Your New Home','Plan internet service before moving day. Compare providers for your new ZIP, request service and coordinate installation with your move.'],
 '/quiz':['What Internet Plan Fits Your Home? Take the Quiz','Answer questions about how you use internet at home and compare suitable speed and plan options for your household.'],
 '/coverage-map':['Internet Coverage Map | Explore Provider Service Areas','Explore reported provider footprints and find local internet options. Use your ZIP to narrow the search and check service at your address.'],
 '/disconnected-internet':['Disconnected Internet | Finding Home Service','Explore the challenges of getting broadband and ways to compare service options when your home lacks an internet connection.'],
 '/internet-monopoly-report':['Internet Provider Choice | Local Broadband Report','Explore differences in broadband provider choice and learn how local network options affect households shopping for internet.'],
 '/resources':['Home Internet Shopping Resources & Guides','Find practical guides for choosing internet, comparing speeds, moving, saving on your monthly bill and setting up your home connection.'],
 '/blog':['Internet Shopping Guides, Tips & Plan Comparisons','Read practical home internet guides about providers, prices, speed needs, switching service and setting up Wi-Fi.'],
 '/about':['About Home Internet Match | Home Internet Shopping','Learn about Home Internet Match, our provider comparison service and how we help households explore plans and request internet service.'],
 '/why-us':['Why Shop with Home Internet Match?','Learn how Home Internet Match helps customers compare partner internet plans, review offer details and request service for their home.'],
 '/contact':['Contact Home Internet Match | Customer Support','Contact our team for help with internet plan questions, service requests and next steps.'],
 '/methodology':['How Home Internet Match Compares Internet Plans','Learn how our site uses reported broadband footprints, advertised offers and partner information to present home internet shopping options.'],
 '/privacy':['Privacy Policy | Home Internet Match','Read how Home Internet Match handles personal information, privacy choices and service request data.'],
 '/terms':['Terms of Service | Home Internet Match','Review the terms governing Home Internet Match, our comparison service and customer service requests.'],
};
const blog=new Map();for(const file of readdirSync(resolve('src/content/blog')).filter(f=>f.endsWith('.md'))){const f=readFileSync(resolve('src/content/blog',file),'utf8').split('---')[1];const val=k=>f.match(new RegExp('^'+k+':\\s*(.+)$','m'))?.[1].trim().replace(/^['"]|['"]$/g,'');const t=val('title'),d=val('description');if(t&&d)blog.set('/blog/'+file.slice(0,-3),meta(t.replace(/\s+(?:in|for) 2027\b/g,'').replace(/2027 buyer's guide/g,'buyer’s guide').replace(/2027 guide/g,'buyer’s guide').replace(/\s{2,}/g,' ').trim(),d));}
const categories={guides:['Internet Buying & Setup Guides','Find practical help choosing a provider, comparing plan prices and getting your home connected.'],comparisons:['Internet Provider & Technology Comparisons','Compare connection types, plan costs and speed needs before choosing your next home internet service.'],deals:['Internet Deals Articles & Savings Guides','Explore plan offers, ways to reduce your internet bill and questions to ask before ordering.'],moving:['Moving & Internet Setup Guides','Get ready for moving day with tips for ordering internet, scheduling setup and testing your new connection.'],technology:['Home Internet Technology Explained','Learn how different internet connections work and compare equipment, speeds and installation needs.'],tips:['Home Internet Tips & Troubleshooting','Get practical tips for Wi-Fi, household speed needs and making better use of your internet plan.'],news:['Internet Industry News & Updates','Read updates about broadband and home internet services.']};
/** All numeric speed/price headlines are derived from a single offer record. Never splice maximum speed and minimum price. */
const dollars=n=>'$'+Number(n).toFixed(2).replace(/\.00$/,'')+'/mo';
const speed=n=>n>=1000?`${n/1000} Gig`:`${n} Mbps`;
const offerRows=rows=>rows.flatMap(p=>(p.offers||[]).filter(o=>Number.isFinite(o.monthlyPrice)&&o.monthlyPrice>0).map(o=>({...o,provider:p.name,slug:p.slug}))).sort((a,b)=>a.monthlyPrice-b.monthlyPrice||b.downloadMbps-a.downloadMbps);
const paired=(o)=>o?.downloadMbps>0&&!o.speedEvidence;
function strongest(rows,{single=false}={}){
 const offers=offerRows(rows),entry=offers[0];
 const gig=offers.find(o=>o.downloadMbps===1000&&o.technology==='fiber'&&o.monthlyPrice<=65);
 const value=offers.find(o=>o.downloadMbps===500&&o.monthlyPrice<=40&&!o.speedEvidence);
 const fiberCount=rows.filter(p=>p.offers?.some(o=>o.technology==='fiber'&&o.monthlyPrice>0)).length;
 if(!single&&fiberCount>=5&&(!gig||gig.monthlyPrice>45))return {text:`Compare ${fiberCount} Fiber Providers`,entry};
 if(single&&['frontier','verizon-fios'].includes(rows[0]?.slug)&&entry)return {text:`Plans From ${dollars(entry.monthlyPrice)}`,entry,pick:entry};
 const pick=gig||value;
 if(pick)return {text:`${speed(pick.downloadMbps)}${pick.technology==='fiber'&&!single?' Fiber':''} From ${dollars(pick.monthlyPrice)}`,entry,pick};
 if(entry)return {text:paired(entry)&&entry.downloadMbps>=300?`${speed(entry.downloadMbps)} From ${dollars(entry.monthlyPrice)}`:`Plans From ${dollars(entry.monthlyPrice)}`,entry,pick:entry};
 return {text:rows.length>1?`Compare ${rows.length} Providers`:'Explore Internet Options',entry:null};
}
const planSentence=o=>o?`${o.provider} lists ${paired(o)?speed(o.downloadMbps)+' at ':''}${dollars(o.monthlyPrice)}${o.speedEvidence?' home internet':''}.`:null;
const withHook=(base,hook)=>`${base} — ${hook}`;
function localMeta(f,place,rows,{provider,zip,area}={}){
 const names=rows.map(x=>x.name),first=names.length===3?names.slice(0,2).join(', ')+' & '+names[2]:names.slice(0,2).join(names.length>2?', ':' & '),h=strongest(provider?[provider]:rows,{single:!!provider});
 const brand=provider?.name;
 const location=zip?`ZIP ${zip} (${place})`:place;
 const base=provider?`${brand}${/internet|fiber|fios|starlink/i.test(brand)?'':' Internet'} in ${place}`:zip?`Internet in ${zip} | ${place}`:area?`${place} Internet`:`${place} Internet Providers`;
 let title=withHook(base,h.text);
 // Retain exact geographic identity even when a title needs a shorter hook.
 if(title.length>65){const compactBase=provider?`${brand} in ${place}`:zip?`${zip} Internet | ${place}`:`${place} Internet`;const compactHook=h.pick&&paired(h.pick)?`${speed(h.pick.downloadMbps)} From ${dollars(h.pick.monthlyPrice)}`:h.text;title=withHook(compactBase,compactHook);if(title.length>70&&h.entry)title=withHook(compactBase,`From ${dollars(h.entry.monthlyPrice)}`);}
 if(f==='provider-city'&&provider){
  const start=`Shop ${brand} in ${place}.`, offer=planSentence(h.pick||h.entry);
  const direct=desc(start,offer,'View plans, local coverage & order service.');
  return meta(title,direct.length<=165?direct:desc(start,offer,'View plans & coverage.'));
 }
 const start=provider?`Compare ${brand} plans in ${location}.`:`Shop internet in ${location}.`;
 const full=desc(start,planSentence(h.pick||h.entry),!provider&&first&&names.length>1?`Compare ${first}${names.length>3?' and more':''}.`:null,'Get more for your money.');
 const shorter=desc(start,planSentence(h.pick||h.entry),provider?'Compare speeds and monthly rates.':`Compare local providers and plans.`);
 return meta(title,full.length<=165?full:shorter);
}
function providerMeta(p,deals=false){const h=strongest([p],{single:true});const base=`${p.name}${/internet|fiber|fios|starlink/i.test(p.name)?'':' Internet'}${deals?' Deals':''}`;
 const speeds=p.offers.filter(paired).map(o=>o.downloadMbps);const max=speeds.length?Math.max(...speeds):null;const typical=p.offers.find(o=>o.speedEvidence)?.speedEvidence;const typicalText=typical?.kind==='typical-range'?`Typical download ${typical.minMbps}–${typical.maxMbps} Mbps.`:typical?.kind==='typical-up-to'?`Typical download up to ${typical.maxMbps}+ Mbps.`:null;
 const d=desc(`${deals?'Shop deals from':'Compare'} ${p.name}${deals?'':' plans'}.`,planSentence(h.pick||h.entry),max?`Speeds up to ${speed(max)}.`:typicalText,deals?'See plan terms and shop offers.':'See plans, prices and coverage.');return meta(withHook(base,h.text),d);}
function comparisonMeta(names,path){return meta(`${names.join(' vs. ')} — Who Gives You More?`,`Compare ${names.join(' and ')} prices, speeds and connection options. See the differences before choosing your next internet plan.`);}
const nationalOffers=offerRows(wired), low=nationalOffers[0], gig=nationalOffers.find(o=>o.technology==='fiber'&&o.downloadMbps===1000), max=Math.max(...nationalOffers.map(o=>o.downloadMbps||0));
const noContract=offerRows(wired.filter(p=>/no annual contract/i.test(p.contract||'')))[0];
Object.assign(staticPages,{
 '/': [`Internet Plans Near You — 1 Gig Fiber From ${dollars(gig.monthlyPrice)}`,`Stop overpaying for home internet. Compare plans from ${dollars(low.monthlyPrice)}, 1 Gig fiber from ${dollars(gig.monthlyPrice)} and speeds up to ${speed(max)}. Find your next plan.`],
 '/providers':['Internet Providers — More Speed for Your Money','Compare home internet providers, real monthly prices and speed tiers. Shop fiber, cable, 5G and satellite plans in one place.'],
 '/internet-providers':['Internet Providers Near You — Find Your City & ZIP','Find internet plans where you live. Compare providers, monthly prices and speeds by city, state or ZIP code.'],
 '/check-availability':['What Internet Can You Get? Check Your ZIP','Enter your ZIP to see reported local internet providers, plan prices and speeds. Find a better fit for your home and budget.'],
 '/deals':['Internet Deals — Get More Speed for Less','Compare internet offers, monthly prices, speed upgrades and plan benefits. Find a deal that makes sense for your home.'],
 '/compare':['Compare Internet Providers — Who Gives You More?','Compare internet providers side by side. See prices, speeds, connection types and plan terms before making your next move.'],
 '/cheap-internet':[`Cheap Internet Plans — From ${dollars(low.monthlyPrice)}`,`Shop low-cost home internet plans from ${dollars(low.monthlyPrice)}. Compare prices and speeds to find a plan that fits your budget.`],
 '/affordable-internet':['Pay Less for Home Internet — Affordable Plans','Find affordable internet without paying for speed you do not need. Compare lower-cost plans, monthly prices and assistance options.'],
 '/best-internet':['Best Internet for Your Home? Find Your Perfect Plan','Find the right home internet speed for streaming, working and gaming. Compare real plan prices and choose what fits your household.'],
 '/fastest-internet':[`Fastest Internet Plans — Up to ${speed(max)} Fiber`,`Compare gigabit and multi-gig fiber internet. Explore plans up to ${speed(max)}, monthly prices and providers before you upgrade.`],
 '/high-speed-internet':['High-Speed Internet — Upgrade Your Speed, Not Your Bill','Compare high-speed fiber and cable internet plans, monthly prices and speed tiers for busy households. Find your next upgrade.'],
 '/home-internet':['Home Internet Plans — More Speed, More Choices','Shop home internet by provider, price and speed. Compare fiber, cable, 5G and satellite options for your household.'],
 '/broadband-internet':['Broadband Internet — Find the Right Connection for Less','Compare broadband technologies, speeds and plan prices. See the difference between fiber, cable and wireless internet.'],
 '/internet-types':['Fiber vs. Cable vs. 5G — Which Internet Is Right for You?','Compare internet connection types, speeds, equipment and installation. Find the technology that works for your home.'],
 '/wireless-internet':['Wireless Home Internet — Go Beyond Cable','Compare T-Mobile Home Internet, AT&T Internet Air and Starlink. See monthly prices, speed ranges and equipment before choosing.'],
 '/internet-for':['Internet for Your Home — Get the Speed You Actually Need','Choose internet for your household, from streaming and gaming to remote work and school. Compare speeds and monthly plans.'],
 '/low-income-internet':['Low-Income Internet — Find Lower-Cost Plans','Explore affordable internet plans and assistance programs. Compare entry-level prices and eligibility requirements to lower your bill.'],
 '/no-contract-internet':[`No-Contract Internet — Plans From ${dollars(noContract.monthlyPrice)}`,'Compare flexible home internet plans without annual contracts. Review prices, speeds and cancellation terms before switching.'],
 '/movers':['Moving? Get Internet Set Up Before Moving Day','Compare internet providers at your new ZIP, choose a plan and request installation. Make your move with one less thing to worry about.'],
 '/quiz':['Stop Paying for Speed You Don’t Need — Internet Quiz','Find your recommended internet speed based on your household, devices and budget. Take the quick quiz and compare matching plans.'],
 '/coverage-map':['Who Offers Internet Near You? See the Coverage Map','Explore reported internet provider coverage by state. Choose a provider, view its footprint and check your ZIP for local plans.'],
 '/bill-analyzer':['Paying Too Much for Internet? Compare Your Bill','Enter your monthly internet bill, speed and ZIP to compare local advertised rates. See what a comparable plan could cost.'],
 '/speed-test':['Internet Speed Test — Getting What You Pay For?','Test your download and upload speeds. See how your connection performs and explore internet plans that fit your household.'],
 '/internet-affordability-index':['Where Is Internet Cheapest in America?','Explore the Home Internet Match affordability index and compare published internet prices across regions. See how local choices affect cost.'],
 '/internet-monopoly-report':['How Much Internet Choice Do Americans Really Have?','See how internet provider choice differs across local broadband markets. Explore reported network competition and find local plans.'],
 '/bill-shock':['Internet Bill Shock? See How to Compare Your Rate','Understand introductory pricing, recurring charges and plan terms. Compare your current internet bill with advertised rates.'],
 '/resources':['Internet Buying Guide — Get More Speed for Less','Use internet shopping tools, speed tests, bill comparisons and guides to choose your next plan with confidence.'],
 '/blog':['Internet Deals, Speed Tips & Money-Saving Guides','Find practical internet shopping advice, provider comparisons, Wi-Fi tips and ways to get more speed for your money.'],
 '/provider/metronet':[`MetroNet Internet Plans — Legacy Rates From $${metroNetLegacyPlans[0].monthlyPrice}/mo`,`Compare MetroNet’s legacy fiber plans: ${metroNetLegacyPlans.map(p=>`${speed(p.downloadMbps)} for ${dollars(p.monthlyPrice)}`).join(', ')}. Shop current T-Mobile Fiber offers.`],
 '/internet-types/fiber':[`Fiber Internet Plans — 1 Gig From ${dollars(gig.monthlyPrice)}`,'Compare fiber internet speeds, prices and connection benefits. See how gigabit and multi-gig fiber stack up against other options.'],
 '/internet-types/cable':['Cable Internet — Compare Gigabit Plans & Prices','See cable internet speed tiers, monthly rates and how cable compares with fiber. Find an internet plan for your household.'],
 '/internet-types/dsl':['DSL Internet — Is It Still Worth Paying For?','Learn how DSL works, compare its limitations and explore fiber, cable or wireless alternatives for your home.'],
 '/internet-types/5g':['5G Home Internet — Cut the Cord on Cable','Compare fixed wireless home internet, typical speed ranges, monthly rates and equipment. Find a wireless alternative.'],
 '/internet-types/satellite':['Satellite Internet — Get Connected Beyond Cable','Explore satellite internet for homes with limited wired options. Compare speeds, plan rates and equipment considerations.'],
 '/internet-types/fixed-wireless':['Fixed Wireless Internet — Another Way to Get Online','Learn how fixed wireless connects your home and compare published plans, speeds and costs with wired alternatives.']
});
export function internet4AllMetadata(input,fallback={}){
 const path=normalizePath(input), family=getSeoDisposition(path)?.family, slug=path.split('/').at(-1);
 if(staticPages[path])return meta(...staticPages[path]);if(blog.has(path))return blog.get(path);if(path.startsWith('/blog/category/')&&categories[slug])return meta(...categories[slug]);
 if(getSupplementalExpansionFamily(path)){
  const c=supplementalLocalContext(path),p=c.provider;
  if(c.location)return localMeta(c.family,c.family==='provider-state'||c.family==='state'?c.location:`${c.name}, ${c.st}`,p?[p]:[...c.wired,...c.options],{provider:p});
  if(c.family==='comparison')return comparisonMeta(c.options.map(o=>o.name),path);
  if(p)return providerMeta(p,c.family==='deals-provider');
 }
 if(family==='cheap-state'){const st=expansionStateDirectory().find(x=>x.state===slug.toUpperCase())?.name||slug.toUpperCase();return meta(`Cheap Internet in ${st} — Find a Better Deal`,`Compare low-cost internet plans in ${st}. Review monthly prices, entry-level speeds and ways to get more for your money.`);}
 const r=getRouteRecord(path);if(r&&['city','neighborhood','zip','state','provider-city','provider-state'].includes(family)){
  const m=getTemplateMarket(path);if(m){const p=family.startsWith('provider-')?m.providers[0]:null;const place=family.endsWith('state')?label(slug):family==='neighborhood'?`${m.name}, ${getRouteRecord(r.parent)?.name||m.name}, ${r.state}`:`${m.name}, ${r.state}`;return localMeta(family,place,!family.startsWith('provider-')&&['city','neighborhood','zip'].includes(family)?[...m.providers,...getSupplementalMarket(m.zipCodes)]:m.providers,{provider:p,zip:family==='zip'?r.market:null,area:family==='neighborhood'});}
 }
 if((family==='provider'||family==='deals-provider')&&providers.has(slug)){const p=providers.get(slug);return providerMeta(p,family==='deals-provider');}
 if(family==='comparison'||family==='historical-comparison'){const h=historicalEditorialGuide(path),names=h?h.options.map(o=>o.name):r.identity.split('|').map(x=>providers.get(x==='verizon'?'verizon-fios':x==='t-mobile-fiber'?'tmobile-fiber':x)?.name||label(x));return comparisonMeta(names,path);}
 if(family==='historical-provider'){const h=historicalEditorialGuide(path);if(h){const n=h.options[0].name;return meta(`${n}${/internet/i.test(n)?'':' Internet'} | Service Guide`,`Explore ${n} internet service, connection types and what to check before choosing a plan for your home.`);}}
 if(family==='historical-location'){const h=historicalLocationGuide(path);if(h)return meta(`Check Internet Near ${h.name}, ${h.state}`,`Explore home internet options near ${h.name}, ${h.state}. Check your service ZIP to compare providers and plans.`);}
 return meta(String(fallback.title||label(slug)||'Home Internet Match'),String(fallback.description||`Explore ${label(slug).toLowerCase()} and home internet shopping information from Home Internet Match.`));
}
