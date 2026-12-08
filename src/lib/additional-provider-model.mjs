const key=v=>String(v||'').toLowerCase().replace(/[^a-z0-9]/g,'');
// Reviewed reporting-name aliases, not fuzzy matches or a new availability catalog.
const aliases={altafibernetworksolutions:'altafiber',mediacomxtream:'mediacom',gfiber:'gfiber',googlefiber:'gfiber',viasatinc:'viasat',coxcommunications:'cox',conexonconnectllc:'conexonconnect',pointbroadbandfiberholdingllc:'pointbroadband',cspirewireless:'cspire',risebroadband:'riseinternet',mobilcommincdbaheavenwirenet:'heavenwire',xiberllc:'xiber',attair:'att',attfiber:'att',armstrongutilitiesinc:'armstrong',wowinternetcablephone:'wow',arvig:'arvigmultiwav',clearwave:'clearwavefiber',blueridgecabletechnologies:'blueridgecable',huntercommunicationsinc:'huntercommunications',greatplainscommunicationsllc:'rightfiberformerlygreatplains',cspire:'cspire',consolidatedcommunications:'consolidatedcommunications'};
const extra=[
 {name:'HughesNet',price:39.99,scope:'Lite plan, first 12 months with ACH; fees extra',planExamples:[{name:'Lite',monthlyUsd:39.99,technology:'satellite',scope:'ACH discount; equipment and other fees extra',promoMonths:12}],date:'2026-12-03',url:'https://www.hughesnet.com/home-satellite-internet-plans',types:['satellite']},
 {name:'Viasat',price:39.99,scope:'Essentials introductory starting price, then $69.99/mo; address dependent',planExamples:[{name:'Essentials',monthlyUsd:39.99,technology:'satellite',scope:'Starting price; then $69.99/mo; address dependent',promoMonths:12}],date:'2026-12-03',url:'https://www.viasat.com/satellite-internet/plans/',types:['satellite']},
 {name:'Cox',url:'https://www.cox.com/residential/internet.html',types:['cable','fiber']},
 {name:'Verizon',planExamples:[{name:'5G Home',monthlyUsd:35,technology:'fixed_wireless',scope:'With eligible Verizon mobile plan; check address'}],url:'https://www.verizon.com/home/internet/',types:['fixed_wireless','fiber']},
 {name:'Heavenwire',planExamples:[{name:'HW-7 · 7 Mbps',downloadMbps:7,monthlyUsd:77.20,technology:'fixed_wireless',scope:'2-year agreement; includes $12.25/mo required fees'},{name:'HW-10 · 10 Mbps',downloadMbps:10,monthlyUsd:102.20,technology:'fixed_wireless',scope:'2-year agreement; includes $12.25/mo required fees'}],url:'https://www.heavenwire.net/heavenwire-services',types:['fixed_wireless']},
 {name:'Xiber',url:'https://xiber.com/residential/residents',types:['fiber']},
 {name:'Consolidated Communications',url:'https://www.consolidated.com/residential',types:['fiber','dsl']},
 {name:'CenturyLink',url:'https://www.centurylink.com/',types:['dsl','fiber']}
];
// Local artwork and verified brand domains take precedence over generic initials.
const brands={spectrum:['spectrum','spectrum.com'],consolidatedcommunications:['consolidated-communications','consolidated.com'],altafiber:['altafiber','altafiber.com'],hughesnet:['hughesnet','hughesnet.com'],viasat:['viasat','viasat.com'],mediacom:['mediacom','mediacomcable.com'],gfiber:['google-fiber','gfiber.com'],astoundbroadband:['astound','astound.com'],fidiumfiber:['fidium','fidiumfiber.com'],sparklight:['sparklight','sparklight.com'],wow:['wow','wowway.com'],ziplyfiber:['ziply','ziplyfiber.com'],cox:['cox','cox.com'],verizon:['verizon','verizon.com'],centurylink:[null,'centurylink.com'],quantumfiber:[null,'q.com'],breezeline:[null,'breezeline.com'],allofiber:[null,'allocommunications.com'],nextlink:[null,'nextlinkinternet.com'],riseinternet:[null,'risebroadband.com'],heavenwire:[null,'heavenwire.net'],xiber:[null,'xiber.com']};
const partnerNames={frontier:['frontier'],kinetic:['kinetic','windstream'],brightspeed:['brightspeed'],spectrum:['spectrum','charter'],xfinity:['xfinity','comcast'],optimum:['optimum','altice'],'att-fiber':['att'],'att-air':['att'],'verizon-fios':['verizon'],'tmobile-fiber':['metronet','metronetholdings','tmobile'],'tmobile-5g':['tmobile'],starlink:['starlink']};
const label=t=>({fiber:'Fiber',cable:'Cable',fixed_wireless:'Fixed wireless',dsl:'DSL',satellite:'Satellite'}[t]||t);
export const normalize=v=>{const k=key(v);if(k.startsWith('windstream'))return 'windstream';return aliases[k]||k;};
const positive=v=>typeof v==='number'&&Number.isFinite(v)&&v>0;
const speedLabel=v=>v>=1000?`${v/1000} Gbps`:`${v} Mbps`;
export function additionalProviderRows(research,references,active=[]){
 const excluded=new Set(active.flatMap(slug=>partnerNames[slug]||[normalize(slug)]));
 const catalog=providerCatalog(references);
 const grouped=new Map();
 for(const n of research?.network||[]){
  if(n[7]!=='2025-12-31'||!positive(n[5]))continue;
  const id=normalize(n[0]),reportId=normalize(n[1]);
  if(excluded.has(id)||excluded.has(reportId))continue;
  const ref=catalog.get(id)||catalog.get(reportId);if(!ref)continue;
  const k=normalize(ref.name);if(excluded.has(k)||!ref.url)continue;
  const row=grouped.get(k)||{key:k,ref,types:new Set(),footprint:0};
  row.types.add(n[3]);row.footprint=Math.max(row.footprint,Number(n[4])||0);grouped.set(k,row);
 }
 return [...grouped.values()].sort((a,b)=>Number(b.types.has('fiber')||b.types.has('cable'))-Number(a.types.has('fiber')||a.types.has('cable'))||b.footprint-a.footprint||a.ref.name.localeCompare(b.ref.name)).map(r=>({...r,types:[...r.types]}));
}

export function providerCatalog(references){return new Map([...extra,...references].map(r=>[normalize(r.name),r]));}
export function excludedProviderKeys(active=[]){return new Set(active.flatMap(slug=>partnerNames[slug]||[normalize(slug)]));}
export function compactPlans(ref,types){const date=new Date().toISOString().slice(0,10);if(ref.historicalPrice||(ref.offerExpiration&&ref.offerExpiration<date))return [];
 const plans=(ref.planExamples||[]).filter(p=>positive(p.monthlyUsd)&&(positive(p.downloadMbps)||p.name)&&(!p.technology||p.technology==='fixed broadband'||types.includes(p.technology))&&(!p.offerExpiration||p.offerExpiration>=date));
 return plans.sort((a,b)=>a.monthlyUsd-b.monthlyUsd||a.downloadMbps-b.downloadMbps).filter((p,i,all)=>all.findIndex(q=>q.monthlyUsd===p.monthlyUsd&&q.downloadMbps===p.downloadMbps)===i).slice(0,2).map(p=>({name:p.name||speedLabel(p.downloadMbps),price:`$${p.monthlyUsd.toFixed(2)}/mo`,scope:p.scope||ref.scope||'Published price example',terms:p.promoMonths?`First ${p.promoMonths} months`:null,url:p.sourceUrl||ref.url}));}
export function cardModel(row){const {ref}=row;let url;try{url=new URL(ref.url);}catch{}if(url?.protocol!=='https:')return null;const b=brands[row.key];const domain=b?.[1]||url.hostname.replace(/^www\./,'');const plans=compactPlans(ref,row.types);for(const p of plans)p.scope='Published example: '+p.scope;const example=positive(ref.price)&&!ref.historicalPrice&&(!ref.offerExpiration||ref.offerExpiration>=new Date().toISOString().slice(0,10));const retailLinks={astoundbroadband:'https://www.astound.com/',quantumfiber:'https://www.quantumfiber.com/',spectrum:'https://www.spectrum.com/internet',verizon:'https://www.verizon.com/home/internet/'};return {key:row.key,name:ref.name,types:row.types.map(label).join(' / '),url:retailLinks[row.key]||url.href,brand:[b?.[0]||null,domain,ref.name],plans,price:example?`$${ref.price.toFixed(2)}/mo`:null,scope:ref.scope||null};}
