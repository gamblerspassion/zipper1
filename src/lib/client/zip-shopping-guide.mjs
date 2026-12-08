import {providerTypicalDownload} from '../offer-speed.mjs';
/** Dedicated ZIP-shopping presentation only; does not change Check Availability or checkout. */
const positive=n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
const money=n=>positive(n)?`$${n.toFixed(2)}/mo`:'Check pricing';
const speed=n=>positive(n)?(n>=1000?`${n/1000} Gbps`:`${n} Mbps`):'Check speed';
export function zipShoppingSummary(result){if(!result||!/^\d{5}$/.test(result.zip))return null;
 const wired=result.providers||[],supplemental=[...(result.wirelessOptions||[])].sort((a,b)=>Number(b.slug==='starlink')-Number(a.slug==='starlink'));
 const row=p=>({slug:p.slug,name:p.name,connection:p.technologies.join(' / '),price:money(p.price),priceLabel:p.priceScope==='select-market'?'Published offer':p.priceScope==='regional-example'?'Regional offer':'Listed rate',terms:p.terms||'',download:p.addressQualification?providerTypicalDownload(p):speed(Math.max(0,...p.offers.map(o=>o.downloadMbps||0))),plans:p.offers.length});
 return {zip:result.zip,name:result.name,state:result.state,wired:wired.map(row),supplemental:supplemental.map(row)};
}
const el=(tag,text,cls)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;return x;};
export function renderZipShoppingGuide(container,result){container.replaceChildren();const model=zipShoppingSummary(result);if(!model){container.hidden=true;return;}
 const groups=[['Wired plans',model.wired],['Wireless and satellite options',model.supplemental]].filter(([,rows])=>rows.length);
 if(groups.length){container.append(el('h2',`Internet plan comparison for ZIP ${model.zip}`),el('p','Compare the listed offers below. Confirm the plan, price and speed available at your home before ordering.'));
 for(const [title,rows] of groups){container.append(el('h3',title));const grid=el('div',undefined,'zip-compare-grid');for(const p of rows){const card=el('article',undefined,'card');const heading=el('h4');const link=el('a',p.name);link.href='/provider/'+encodeURIComponent(p.slug)+'/';heading.append(link);card.append(heading,el('p',p.connection),el('p',p.priceLabel),el('strong',p.price),el('p','Download: '+p.download),el('p',p.plans+' listed '+(p.plans===1?'plan':'plans')));if(p.terms){const terms=el('details');terms.append(el('summary','Price and eligibility details'),el('p',p.terms));card.append(terms);}grid.append(card);}container.append(grid);}}
 const h=el('section',undefined,'zip-buying-guide');h.append(el('h2','Choose internet for your home'),el('p','100–300 Mbps is a common starting point for browsing, calls and a few streams. Compare 500 Mbps or faster if several people use the connection heavily at the same time. Check upload speeds for work and backups, and latency for gaming.'),el('p','Compare the full monthly cost, equipment, installation and promotion terms. Confirm your new service before cancelling an existing plan.'));const a=el('a','Check availability at your exact address','btn btn-secondary');a.href='/check-availability?zip='+model.zip;h.append(a);container.append(h);container.hidden=false;
}
