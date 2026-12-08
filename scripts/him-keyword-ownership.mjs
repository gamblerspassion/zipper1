// All historical terms receive exactly one review decision. Not a rank or volume forecast.
import fs from 'node:fs';
import {listSeoDispositions} from '../src/lib/seo-publication.mjs';
import {getRouteRecord} from '../src/lib/geographic-routes.mjs';
import {listZipCodes,getNationalAdvertisedMarket} from '../src/lib/commercial-market.mjs';
import {supplementalOffers} from '../src/lib/supplemental-catalog.mjs';
import {postalShoppingUrl,routeScope} from '../src/lib/geographic-scope.mjs';
const norm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ');
const rows=JSON.parse(fs.readFileSync(process.argv[2]||'evidence/keyword-audit/records.json','utf8')),out=process.argv[3]||'evidence/keyword-ownership';
const catalog=[...getNationalAdvertisedMarket(),...supplementalOffers()],active=new Set(catalog.map(p=>p.slug));
const dispositions=new Map(listSeoDispositions().map(r=>[r.path,r])),usable=p=>['INDEX','NOINDEX_FOLLOW'].includes(dispositions.get(p)?.decision);
const zipSet=new Set(listZipCodes());
const groups=new Map();for(const r of rows){const key=r.keyword;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);}
const aliases=[
 ['att-air',/\b(?:at t|at and t|att) (?:internet air|air internet)\b/],
 ['att-fiber',/\b(?:at t|at and t|att) (?:fiber|fibre|fiberoptic|fiber optic)\b/],
 ['tmobile-fiber',/\b(?:t mobile|tmobile|t fiber|tfiber) (?:fiber|fibre)\b|\b(?:t fiber|tfiber)\b/],
 ['tmobile-5g',/\b(?:t mobile|tmobile)\b/],
 ['verizon-fios',/\b(?:verizon fios|fios)\b/],
 ['verizon-5g',/\bverizon (?:5g|lte)\b/],
 ['att-unqualified',/\b(?:at t|at and t|att)\b/],
 ['verizon-unqualified',/\bverizon\b/],
 ['spectrum',/\b(?:spectrum|charter)\b/],['xfinity',/\b(?:xfinity|comcast)\b/],
 ['frontier',/\bfrontier\b/],['brightspeed',/\b(?:brightspeed|bright speed)\b/],
 ['kinetic',/\b(?:kinetic|windstream)\b/],['optimum',/\b(?:optimum|altice|cablevision|óptimo)\b/],
 ['starlink',/\b(?:starlink|star link)\b/],['metronet',/\b(?:metronet|metro net)\b/],
 ['altafiber',/\b(?:altafiber|alta fiber|cincinnati bell)\b/],['earthlink',/\b(?:earthlink|earth link)\b/],
 ['google-fiber',/\b(?:google fiber|googlefiber|gfiber)\b/],['cox',/\bcox\b/],
 ['hughesnet',/\b(?:hughesnet|hughes net)\b/],['viasat',/\bviasat\b/],
 ['fidium',/\bfidium\b/],['mediacom',/\bmediacom\b/],['ziply',/\bziply\b/],['wow',/\bwow\b/],['uscellular',/\b(?:us cellular|uscellular)\b/],['geolinks',/\b(?:geolinks|geo links)\b/]
];
const support=/\b(?:outage|outages|down detector|downdetector|login|log in|sign in|my account|bill pay|pay bill|pay my bill|payment address|customer service|customer care|tech support|technical support|support number|phone number|telephone number|contact number|help number|cancel service|return equipment|reset password|password|email login|careers|jobs|salary)\b/;
const diagnostic=/\b(?:speed\s*(?:test|check|meter|checker)|test (?:my |your |the )?(?:internet|wifi|wi fi|network|speed|bandwidth)|ookla|speedtest|check (?:my |your )?speed|measure (?:my |your )?(?:speed|internet)|speedometer|ping test|bandwidth test|upload test|download test|test de velocidad)\b/;
const mobile=/\b(?:iphone|galaxy|smartphone|cell phone|cellular phone|phone plans?|mobile plans?|mobile phones?|sim card|prepaid|postpaid|roaming|unlimited talk|(?:new|free) phone|family phone|phone line|magenta|metro pcs|metropcs)\b/;
const business=/\b(?:business|enterprise|commercial|dedicated|wholesale)\s+(?:fiber|internet|broadband|service|plans?|connection)\b|\b(?:internet|broadband|fiber) for (?:business|businesses)\b/;
const internet=/\b(?:internet|broadband|wi fi|wifi|fiber|fibre|isp|isps|home internet|fios|satellite internet)\b/;
const purchase=/\b(?:plans?|packages?|prices?|pricing|cost|costs|deals?|offers?|promotions?|specials?|availability|available|coverage|service area|order|buy|subscribe|sign up|providers?|companies|carriers|options|near me|in my area|compare|vs|versus|cheapest|cheap|affordable|best|fastest)\b/;
const commercialGeo=/\b(?:internet|broadband|fiber|fibre|wifi|wi fi|isp|isps|cable)\b/;
const states={al:'alabama',ak:'alaska',az:'arizona',ar:'arkansas',ca:'california',co:'colorado',ct:'connecticut',de:'delaware',dc:'district of columbia',fl:'florida',ga:'georgia',hi:'hawaii',id:'idaho',il:'illinois',in:'indiana',ia:'iowa',ks:'kansas',ky:'kentucky',la:'louisiana',me:'maine',md:'maryland',ma:'massachusetts',mi:'michigan',mn:'minnesota',ms:'mississippi',mo:'missouri',mt:'montana',ne:'nebraska',nv:'nevada',nh:'new hampshire',nj:'new jersey',nm:'new mexico',ny:'new york',nc:'north carolina',nd:'north dakota',oh:'ohio',ok:'oklahoma',or:'oregon',pa:'pennsylvania',ri:'rhode island',sc:'south carolina',sd:'south dakota',tn:'tennessee',tx:'texas',ut:'utah',vt:'vermont',va:'virginia',wa:'washington',wv:'west virginia',wi:'wisconsin',wy:'wyoming'};
const stateNames=Object.entries(states).sort((a,b)=>b[1].length-a[1].length);
const cityMap=new Map(),stateMap=new Map();
for(const [path,d] of dispositions){if(!usable(path)||!['city','state'].includes(d.family))continue;const r=getRouteRecord(path)||routeScope(path),st=r?.state?.toLowerCase();if(!st||!r?.name)continue;if(d.family==='state')stateMap.set(st,path);else {const name=norm(r.name);if(!cityMap.has(name))cityMap.set(name,[]);cityMap.get(name).push({path,st});}}
const major={'cincinnati':'oh','columbus':'oh','dayton':'oh','cleveland':'oh','dallas':'tx','houston':'tx','san antonio':'tx','austin':'tx','fort worth':'tx','phoenix':'az','tampa':'fl','orlando':'fl','miami':'fl','jacksonville':'fl','atlanta':'ga','chicago':'il','new york city':'ny','nyc':'ny','los angeles':'ca','san diego':'ca','san francisco':'ca','sacramento':'ca','seattle':'wa','portland':'or','denver':'co','colorado springs':'co','boston':'ma','philadelphia':'pa','pittsburgh':'pa','baltimore':'md','detroit':'mi','milwaukee':'wi','minneapolis':'mn','charlotte':'nc','raleigh':'nc','nashville':'tn','memphis':'tn','louisville':'ky','lexington':'ky','davenport':'ia','des moines':'ia','omaha':'ne','las vegas':'nv','tucson':'az','albuquerque':'nm','new orleans':'la','oklahoma city':'ok','tulsa':'ok','el paso':'tx','kansas city':'mo','st louis':'mo','salt lake city':'ut','grand rapids':'mi'};
const blocked=new Set('mobile bright speed cost home house free deal network internet fiber cable wifi wireless satellite service provider providers plan plans price prices area local near me best high low fast general city town center new york washington orange union'.split(' '));
function locate(q,original,brandContext=false){
 const zip=q.match(/\b\d{5}\b/g)||[];if(zip.length&&(brandContext||/\b(?:zip|postal|internet providers?|internet (?:in|near)|fiber (?:in|near)|availability)\b/.test(q))&&!/\b\d{5}\s*(?:mbps|gbps|gig|dollars)\b/.test(q)){const z=zip.filter(x=>zipSet.has(x));if(z.length===1)return {zip:z[0]};return {ambiguous:'unverified or multiple ZIPs'};}
 let st=null,body=q,full=false;for(const [code,name] of stateNames){if(body.endsWith(' '+name)){st=code;body=body.slice(0,-name.length).trim();full=true;break;}}
 if(!st){const last=body.split(' ').at(-1);if(states[last]&&!['in','or','me','hi','as','ok','id','la'].includes(last)){st=last;body=body.slice(0,-last.length).trim();}else if(states[last]&&new RegExp(',\\s*'+last+'$','i').test(original)){st=last;body=body.slice(0,-last.length).trim();}}
 const words=body.split(' ');for(let n=Math.min(5,words.length-(brandContext?0:1));n>0;n--){const name=words.slice(-n).join(' ');if(blocked.has(name))continue;const target=name==='nyc'||name==='new york city'?'new york':name;const matches=cityMap.get(target)||[];if(!matches.length)continue;const before=words.slice(0,-n).join(' ');if(!brandContext&&!commercialGeo.test(before)&&!purchase.test(before))continue;
 if(st){const m=matches.filter(x=>x.st===st);if(m.length===1)return {path:m[0].path,confidence:full?'full_state_and_city':'explicit_state_and_city'};if(m.length>1)return {ambiguous:'multiple city routes'};continue;}
 // Common-word and unqualified small-town matches are not sufficient. Major markets are candidates, not proof of searcher location.
 if(major[name]){const m=matches.filter(x=>x.st===major[name]);if(m.length===1)return {path:m[0].path,confidence:'major_market_assumption_review'};}
 if(/\b(?:in|near|around) $/.test(before+' ')&&name.length>4)return {ambiguous:'unqualified place name'};
 }
 if(st&&full&&stateMap.has(st))return {path:stateMap.get(st),confidence:'explicit_state'};
 return {};
}
function intent(q){if(/\b(?:vs|versus|compare|comparison|alternatives?)\b/.test(q))return 'comparison';if(/\b(?:cheap|cheapest|affordable|low cost|budget|under \d+|lower bill|save money)\b/.test(q))return 'affordability';if(/\b(?:deals?|promotions?|specials?|offers?|discounts?|promo|coupon)\b/.test(q))return 'promotion';if(/\b(?:availability|available|coverage|service area|zip|address|near me|in my area)\b/.test(q))return 'availability';if(/\b(?:plans?|pricing|price|prices|cost|packages?)\b/.test(q))return 'plans_price';if(/\b(?:gigabit|gig|gbps|mbps|fastest|high speed|speed)\b/.test(q))return 'speed';if(/\b(?:fiber|fibre|cable|satellite|5g|fixed wireless|dsl)\b/.test(q))return 'technology';return 'provider_choice';}
function classify(k){let q=norm(k),remainder=q,brands=[];for(const [slug,re] of aliases){if(re.test(remainder)){brands.push(slug);remainder=remainder.replace(re,' ').replace(/\s+/g,' ').trim();}}
 const topic=intent(q),brand=brands[0]||null;
 const record=(status,reason,owner=null,location=null)=>({status,reason,owner,publication:owner?dispositions.get(owner)?.decision||'UTILITY':null,intent:topic,brands,location});
 const home=/\b(?:home internet|fiber internet|cable internet|internet air|5g home|internet at home|internet plans|internet service)\b/.test(q);
 if(diagnostic.test(q)&&!support.test(q)){const p='/speed-test';return record('UTILITY_INTENT','Diagnostic visit, separate from ordering intent; existing test may lead to shopping.',usable(p)?p:null);}
 if(support.test(q))return record('EXCLUDE_NONSHOPPING','Support or account intent; do not imply provider support.');
 if(business.test(q))return record('EXCLUDE_NONRESIDENTIAL','Business service rather than residential.');
 if(mobile.test(q)&&!home)return record('EXCLUDE_NONRESIDENTIAL','Mobile phone plan/device intent.');
 if(/\b(?:stores?|retail locations?|store hours|store locator)\b/.test(q)&&!home)return record('EXCLUDE_NONSHOPPING','Retail store navigation, not home internet ordering.');
 if(/\b(?:tv|television|cable tv|directv|dish network)\b/.test(q)&&!internet.test(q))return record('EXCLUDE_NONRESIDENTIAL','Television-only intent.');
 if(/\b(?:broadbandnow|broadband now|allconnect|internetadvisor|internet advisor|broadbandsearch|broadband search|highspeedinternet com)\b/.test(q))return record('EXCLUDE_NONSHOPPING','Competitor brand navigation; no misleading brand landing page.');
 if(!internet.test(q)&&!(brand&&purchase.test(q))&&!(brand&&remainder&&locate(remainder,k,true).path))return record('REVIEW_AMBIGUOUS','No explicit residential internet or recognized provider shopping signal.');
 if(/\b(?:how to|what is|what does|definition|meaning of|why is|how does|how fast)\b/.test(q)&&!purchase.test(q))return record('REVIEW_INFORMATIONAL','Potential useful supporting guide, not commercial page by default.');
 if(/\b(?:free internet|free wifi|free wi fi|acp|affordable connectivity program)\b/.test(q))return record('HOLD_CLAIM','Eligibility/offer requires separate currently sourced evidence.');
 const geo=locate(remainder,k,!!brand&&internet.test(q));
 if(brands.length>1){const pairs=[...new Set(brands)];if(pairs.length===2&&pairs.every(x=>active.has(x))){const a='/compare/'+pairs.join('-vs-'),b='/compare/'+[...pairs].reverse().join('-vs-');const p=[a,b].find(usable);if(p&&!geo.path&&!geo.zip)return record('EXISTING_ROUTE','Verified existing provider pair; validate distinct intent and offer evidence.',p);}return record('HOLD_COMPARISON','Verify actual overlapping offerings and existing comparison page; do not create from phrase alone.',null,geo);}
 if(brand&&!active.has(brand)){
   if(['att-unqualified','verizon-unqualified'].includes(brand))return record('REVIEW_PRODUCT_AMBIGUITY','Brand may refer to multiple residential services; do not silently assign fiber/5G.',null,geo);
   const hub='/provider/'+brand;if(usable(hub))return record('REVIEW_NONPARTNER','Existing nonpartner or legacy brand reference; no claim of orderable offers.',hub,geo);
   return record('HOLD_NONPARTNER','Provider not in verified active catalog; research-only opportunity.',null,geo);
 }
 if(geo.ambiguous)return record('REVIEW_GEOGRAPHY',geo.ambiguous,null,geo);
 if(geo.zip){const p='/internet-providers/zip/'+geo.zip;if(brand)return record('REVIEW_PROVIDER_ZIP','Exact ZIP and brand; check existing ZIP/brand network overlap before assigning organic owner.',usable(p)?p:null,geo);if(usable(p))return record('EXISTING_ROUTE','Exact ZIP guide; qualify availability by address.',p,geo);return record('UTILITY_ONLY','Existing exact lookup serves this ZIP; no new indexed page justified.',null,{...geo,shopUrl:postalShoppingUrl(geo.zip)});}
 if(geo.path){let p=geo.path;const family=dispositions.get(p)?.family;if(brand){const local='/provider/'+brand+'/'+p.split('/').at(-1);if(usable(local)&&['provider-city','provider-state'].includes(dispositions.get(local)?.family))p=local;else return record('REVIEW_LOCAL_BRAND','No verified matching local brand route; do not substitute a different geography.',p,geo);}
 return record(geo.confidence==='major_market_assumption_review'?'REVIEW_MAJOR_MARKET':'EXISTING_ROUTE','One geographic owner for related commercial intents; no duplicate cheap/fiber city page by default.',p,geo);}
 if(brand){const deal='/deals/'+brand;const p=topic==='promotion'&&usable(deal)?deal:'/provider/'+brand;if(!usable(p))return record('HOLD_MISSING_HUB','Active catalog brand has no confirmed usable hub.');return record('EXISTING_ROUTE','Provider plan hub or dedicated existing promotions page, according to explicit purchase intent.',p);}
 let p=null;
 if(/\b(?:moving|move in|relocation|transfer internet|new apartment)\b/.test(q))p='/movers';
 else if(/\b(?:no contract|without contract|without a contract)\b/.test(q))p='/no-contract-internet';
 else if(/\b(?:low income|government assistance|internet assistance)\b/.test(q))p='/low-income-internet';
 else if(/\b(?:address|zip|postal)\b/.test(q))p='/check-availability';
 else if(/\b(?:near me|in my area|local providers|providers in my)\b/.test(q))p='/internet-providers';
 else if(/\b(?:lower (?:my |your )?(?:internet )?bill|reduce (?:my |your )?(?:internet )?bill|cost of internet|internet (?:monthly )?bill|internet cost per month)\b/.test(q))p='/affordable-internet';
 else if(topic==='affordability')p='/cheap-internet';
 else if(topic==='promotion')p='/deals';
 else if(/\b(?:fiber|fibre)\b/.test(q))p='/internet-types/fiber';
 else if(/\b(?:satellite)\b/.test(q))p='/internet-types/satellite';
 else if(/\b(?:5g|fixed wireless|wireless home internet)\b/.test(q))p='/wireless-internet';
 else if(/\bcable\b/.test(q))p='/internet-types/cable';
 else if(/\b(?:fastest|multi gig)\b/.test(q))p='/fastest-internet';
 else if(/\b(?:gigabit|high speed)\b/.test(q))p='/high-speed-internet';
 else if(topic==='comparison')p='/compare';
 else if(purchase.test(q)||home)p='/home-internet';
 if(!p||!usable(p))return record('REVIEW_INFORMATIONAL','Broad, ambiguous or unsupported intent; no forced owner.');
 return record('EXISTING_ROUTE','Clustered to current relevant hub; no new page or publication change.',p);
}
const assignments=[...groups].map(([keyword,obs])=>({keyword,...classify(keyword),historicalVolumes:[...new Set(obs.map(r=>r.volume))].sort((a,b)=>a-b),advertiserCompetition:[...new Set(obs.map(r=>r.adIndex).filter(x=>x!==null))].sort((a,b)=>a-b),sources:[...new Set(obs.map(r=>r.source))],organicDifficulty:null,currentVolume:null}));
const by=(a,key)=>Object.fromEntries([...a.reduce((m,r)=>m.set(key(r),(m.get(key(r))||0)+1),new Map())].sort((a,b)=>b[1]-a[1]));
const summary={records:rows.length,uniqueKeywords:groups.size,decisions:assignments.length,byStatus:by(assignments,r=>r.status),byIntent:by(assignments,r=>r.intent),byFamily:by(assignments.filter(r=>r.owner),r=>dispositions.get(r.owner)?.family||'utility'),topOwners:Object.entries(by(assignments.filter(r=>r.status==='EXISTING_ROUTE'&&r.owner),r=>r.owner)).slice(0,40),newRoutes:0,organicDifficultyVerified:false,assignmentType:'candidate; not manual SERP approval'};
const check=(keyword,expected)=>{const r=assignments.find(x=>x.keyword===keyword);if(!r||!expected(r))throw Error('Regression '+keyword+' '+JSON.stringify(r));};
check('spectrum internet',r=>r.owner==='/provider/spectrum');
check('t mobile home internet',r=>r.owner==='/provider/tmobile-5g');
check('internet providers cincinnati',r=>r.owner?.includes('cincinnati')&&r.status==='REVIEW_MAJOR_MARKET');
check('bright speed fiber',r=>r.owner==='/provider/brightspeed');
check('at&t fiber columbus ohio',r=>r.location?.path==='/internet-providers/columbus-oh'&&r.owner?.includes('columbus-oh'));
check('internet speed test',r=>r.status==='UTILITY_INTENT'&&r.owner==='/speed-test');
check('cheap internet plans',r=>r.owner==='/cheap-internet');
if(assignments.length!==10856||assignments.some(r=>r.owner&&!usable(r.owner)))throw Error('Inventory/owner invariant failed');
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(out+'/assignments.json',JSON.stringify(assignments,null,2));fs.writeFileSync(out+'/summary.json',JSON.stringify(summary,null,2));fs.writeFileSync(out+'/review.json',JSON.stringify(assignments.filter(r=>!r.status.startsWith('EXCLUDE')&&r.status!=='EXISTING_ROUTE'),null,2));console.log(JSON.stringify(summary,null,2));
