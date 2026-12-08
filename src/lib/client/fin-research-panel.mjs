// Detailed evidence loads as shoppers approach the visible section; order cards use their own compact inputs.
const label=t=>({fiber:'Fiber',cable:'Cable',fixed_wireless:'Fixed wireless',dsl:'DSL',satellite:'Satellite'}[t]||t||'Unspecified');
const validZip=z=>typeof z==='string'&&/^\d{5}$/.test(z);
const node=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
const cache=new Map();
export async function loadResearch(zip,fetcher=fetch){
 if(!validZip(zip))return null;
 const key=zip.slice(0,3);
 let p=cache.get(key);
 if(!p){p=fetcher('/data/fin-research/zip-'+key+'.json').then(r=>{if(r.status===404)return {};if(!r.ok)throw Error('Research unavailable');return r.json();}).catch(e=>{cache.delete(key);throw e;});cache.set(key,p);if(cache.size>16)cache.delete(cache.keys().next().value);}
 return (await p)[zip]||null;
}
const finite=v=>typeof v==='number'&&Number.isFinite(v);
const number=v=>finite(v)?v.toLocaleString():'Not reported';
function section(body,title,rows,format){if(!rows.length)return;body.append(node('h4',title));const list=node('ul');for(const row of rows)list.append(node('li',format(row)));body.append(list);}
function researchTable(body,title,headers,rows,format){
 if(!rows.length)return;
 const section=node('section');section.className='zip-research-section';section.append(node('h3',title));
 const scroll=node('div');scroll.className='zip-research-scroll';scroll.tabIndex=0;scroll.setAttribute('role','region');scroll.setAttribute('aria-label',title);
 const table=node('table');table.className='zip-research-table';const head=node('thead'),tr=node('tr');for(const h of headers){const th=node('th',h);th.scope='col';tr.append(th);}head.append(tr);table.append(head);
 const tbody=node('tbody');for(const row of rows){const r=node('tr');for(const v of format(row)){const td=node('td');if(typeof v==='string')td.textContent=v;else td.append(v);r.append(td);}tbody.append(r);}table.append(tbody);scroll.append(table);section.append(scroll);body.append(section);
}
export function detailedResearchPanel(zip,{visible=false}={}){
 const panel=node(visible?'section':'details');panel.className='zip-detailed-research'+(visible?' zip-research-visible':'');panel.append(node(visible?'h2':'summary',visible?'Internet coverage and speeds in ZIP '+zip:'Compare reported technologies, coverage and speeds'));const body=node('div');panel.append(body);let pending=false,done=false;
 const refresh=async()=>{if((!visible&&!panel.open)||pending||done)return;pending=true;body.textContent='Loading local research…';try{const data=await loadResearch(zip);body.replaceChildren();if(!data){body.append(node('p','No direct ZIP-area research is available in this archive. This does not mean internet service is unavailable.'));done=true;return;}
 body.append(node('p','ZIP-area reporting snapshot, December 2025. Reporting networks may overlap or use other retail names. Coverage and speed are separate source observations, not plans, actual performance or address qualification.'));
 const network=data.network.filter(n=>n[7]==='2025-12-31'&&finite(n[4])&&n[4]>=0&&n[4]<=100&&finite(n[5])&&finite(n[6])&&n[6]>0&&n[5]>=0&&n[5]<=n[6]);
 if(visible){researchTable(body,'Internet coverage by network',['Network','Connection type','Reported coverage','Locations reported'],network,n=>[n[0],label(n[3]),number(n[4])+'%',number(n[5])+' of '+number(n[6])]);}
 else section(body,'Reported network footprints',network,n=>`${n[0]} · ${label(n[3])}: ${number(n[4])}% (${number(n[5])} of ${number(n[6])} source locations)`);
 const speeds=data.speed.filter(s=>finite(s[3])&&s[3]>0&&String(s[8]).includes('2025-12'));
 if(visible){const mbps=v=>finite(v)?number(v)+' Mbps':'Not reported';researchTable(body,'Fastest reported network speeds',['Network','Connection type','Maximum download','Maximum upload'],[...speeds].sort((a,b)=>b[3]-a[3]),s=>[s[0],label(s[2]),mbps(s[3]),mbps(s[4])]);}
 else section(body,'Reported network speed ceilings',speeds,s=>`${s[0]} · ${label(s[2])}: ${number(s[3])} Mbps download; ${number(s[4])} Mbps upload`);
 section(body,'Reported gigabit download threshold locations',data.speed.filter(s=>['fiber','cable'].includes(s[2])&&Number.isInteger(s[5])&&s[5]>0&&Number.isInteger(s[6]?.['1000'])&&Number.isInteger(s[6]?.['2000'])&&s[6]['1000']>0&&s[6]['1000']<=s[5]&&s[6]['2000']>=0&&s[6]['2000']<=s[6]['1000']&&String(s[8]).includes('2025-12')),s=>`${s[0]} · ${label(s[2])}: ${number(s[6]['1000'])} of ${number(s[5])} network source locations at 1,000 Mbps; ${number(s[6]['2000'])} at 2,000 Mbps (nested counts, not retail availability).`);
 section(body,'Matched 100/20 Mbps source qualification',Array.isArray(data.qualification)?data.qualification:[],n=>`${n[0]} · ${label(n[1])}: ${number(n[2])} overall reported locations; ${number(n[3])} meet the reported 100/20 Mbps threshold; ${number(n[4])} ZIP source locations. This is matched source evidence, not current speed or service eligibility.`);
 if(Array.isArray(data.qualificationVariants)&&data.qualificationVariants.length){body.append(node('p','Some fixed wireless reports have multiple source technology codes and different qualification counts. Their source variants are retained separately; no combined threshold number is asserted.'));section(body,'Separate fixed wireless source variants',data.qualificationVariants,n=>`${n[0]}: ${number(n[2])} reported locations out of ${number(n[3])}; source technology-code qualification counts: ${n[5].map(v=>v[0]+': '+number(v[1])).join('; ')}. Counts may overlap.`);}
 if(Array.isArray(data.archival)&&data.archival.length){const historical=node('details');historical.append(node('summary','Earlier mapped-area research (date not independently confirmed)'),node('p','These earlier H3 cell observations are separate from the December 2025 location reports. A map cell is not a home, subscription or address-level service check.'));const names={A19:'Fiber reported',A20:'Cable reported without fiber',A22:'Two or more distinct fiber reporting identities',A24:'Exactly one of fiber or cable reported'};section(historical,'Observed map cells',data.archival.filter(a=>Object.hasOwn(names,a[0])),a=>`${names[a[0]]}: ${number(a[1])} of ${number(a[2])} observed cells (${number(a[3])}%)`);body.append(historical);}
 const borders=data.border.filter(b=>validZip(b[0]));
 if(visible){const pct=v=>finite(v)?number(v)+'%':'Not reported';researchTable(body,'Compare neighboring ZIP areas',['Nearby ZIP','Leading reported fiber coverage','Leading reported cable coverage'],borders,b=>{const a=node('a',b[0]+(b[1]?', '+b[1]:'')+(b[2]?', '+b[2]:''));a.href='/zip-results/?zip='+b[0];return [a,pct(b[4]),pct(b[5])];});}
 else section(body,'Bordering ZIP comparisons',borders,b=>`${b[0]}${b[1]?', '+b[1]:''}${b[2]?', '+b[2]:''} — leading reported fiber footprint: ${finite(b[4])?number(b[4])+'%':'Not reported'}; cable: ${finite(b[5])?number(b[5])+'%':'Not reported'}`);
 done=true;}catch{body.textContent='Local research could not be loaded.';if(visible){const retry=node('button','Retry local research');retry.type='button';retry.className='btn btn-secondary';retry.addEventListener('click',refresh);body.append(retry);}else body.append(node('p','Close and reopen to retry.'));}finally{pending=false;}};
 if(visible){
  if(typeof IntersectionObserver==='function'){
   const loadButton=node('button','View local coverage and speed research');loadButton.type='button';loadButton.className='btn btn-secondary';body.append(loadButton);
   const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();void refresh();}},{rootMargin:'300px 0px'});
   loadButton.addEventListener('click',()=>{observer.disconnect();void refresh();});
   observer.observe(panel);
  }else void refresh();
 }else panel.addEventListener('toggle',refresh);return panel;
}
