/** Local buying advice uses exact associated ZIP observations and the approved catalog. */
import {getZipEvidence,getCommercialProviders} from './commercial-market.mjs';
import {getSupplementalMask} from './supplemental-market.mjs';
import {supplementalOffers} from './supplemental-catalog.mjs';
const labels=new Map(getCommercialProviders().map(p=>[p.slug,p.name]));
export function localShoppingAdvice(zips,selected=null){
 const unique=[...new Set(zips)], counts=new Map(), examples=new Map();
 let multi=0, fiber=0,cable=0,alternateOnly=0,mask=0;
 for(const zip of unique){const wired=getZipEvidence(zip),m=getSupplementalMask(zip);mask|=m;
  if(wired.length>1)multi++;if(wired.some(x=>x.technologies.includes('fiber')))fiber++;if(wired.some(x=>x.technologies.includes('cable')))cable++;if(!wired.length&&m)alternateOnly++;
  for(const p of wired){counts.set(p.slug,(counts.get(p.slug)||0)+1);if(!examples.has(p.slug))examples.set(p.slug,zip);}
 }
 const total=unique.length,options=supplementalOffers(mask),altNames=options.map(x=>x.name);
 const ranked=[...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
 const lead=ranked[0],comparison=ranked.filter(([s])=>s!==selected).slice(0,3).map(([s])=>labels.get(s));
 const tips=[];
 if(selected&&counts.has(selected)){const n=counts.get(selected);tips.push(`${labels.get(selected)} appears in ${n} of ${total} ZIP ${total===1?'area':'areas'} in this guide. Start with ZIP ${examples.get(selected)} if it matches your home; otherwise enter your own ZIP.`);if(comparison.length)tips.push(`Also compare ${comparison.join(', ')} if you are switching. Their service reports cover parts of the same market, so check your exact address for the options you can order.`);}
 else if(lead)tips.push(`${labels.get(lead[0])} is listed in ${lead[1]} of ${total} associated ZIP ${total===1?'area':'areas'}. Start with your own ZIP to compare the plans closest to home.`);
 if(fiber&&cable)tips.push(`Fiber is reported in ${fiber} ZIP ${fiber===1?'area':'areas'} and cable in ${cable}. Compare the upload speed as well as the monthly bill if you work from home or share large files.`);
 else if(fiber)tips.push(`Fiber is listed in ${fiber} ZIP ${fiber===1?'area':'areas'}. If you can get it at home, compare entry and gigabit tiers before paying for more speed than you need.`);
 else if(cable)tips.push(`Cable is listed in ${cable} ZIP ${cable===1?'area':'areas'}. Compare the upload tier and equipment cost when choosing a package.`);
 if(altNames.length)tips.push(`${altNames.join(', ')} ${altNames.length===1?'offers':'offer'} another way to get connected.${alternateOnly?` ${alternateOnly} associated ZIP ${alternateOnly===1?'area has':'areas have'} a wireless or satellite report but no wired partner report.`:''} Compare gateway or dish setup and the price for your home.`);
 return {total,multi,fiber,cable,alternateOnly,options,tips,comparison};
}
