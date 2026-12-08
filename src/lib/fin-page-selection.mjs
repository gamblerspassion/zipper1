/** Presentation-only reconciliation of existing FIN facts. Raw evidence and commercial rules stay intact. */
import {localNetworkMatchup,providerLocalMatchup} from './fin-geographic-matchup.mjs';
import {localContext} from './fin-local-context.mjs';
import {editorialExamples} from './fin-editorial.mjs';
import {extendedExamples,providerSpeedContrast} from './fin-extended.mjs';
const key=(...a)=>JSON.stringify(a);
const footprint=(z,t,r)=>key('footprint','2025-12-31',z,t,...r.slice(0,4));
const speed=(z,t,name,up)=>key('upload','2025-12-31',z,t,name,up);
const border=(a,b,t,x,y)=>key('border','2025-12-31',t,...(a<b?[a,x,b,y]:[b,y,a,x]));
export function selectPageResearch(scope,{statewide=false,excludeKinds=[],excludeTopics=[]}={}){
 const matchup=localNetworkMatchup(scope),providerMatchup=providerLocalMatchup(scope),context=localContext(scope),providerContrast=scope.provider?providerSpeedContrast(scope.zips,scope.provider):null;
 const visible=new Set();
 for(const r of matchup?.rows||[])for(const [t,n] of Object.entries(r.network))if(n)visible.add(footprint(r.zip,t,[n.name,n.percent,n.locations,n.denominator]));
 for(const c of matchup?.contrasts||[]){const lo=matchup.rows.find(r=>r.zip===c.low).network[c.type],hi=matchup.rows.find(r=>r.zip===c.high).network[c.type];visible.add(border(c.low,c.high,c.type,lo.percent,hi.percent));}
 const ex=context?.currentExample;if(ex?.speedContrast)for(const x of [ex.speedContrast.wired,ex.speedContrast.wireless])if(x.upload!==null)visible.add(speed(ex.zip,x.technology,x.name,x.upload));
 const choice=context?.choiceExample;if(choice?.kind==='smaller'){const facts=choice.rows.map(r=>footprint(choice.zip,r[1],[r[0],r[2],r[3],r[4]]));if(facts.every(k=>visible.has(k)))context.choiceExample=null;else for(const k of facts)visible.add(k);}
 const editorialFacts=([z,k,a,b,c,d])=>k==='footprint'?[footprint(z,'fiber',a),footprint(z,'cable',b)]:k==='border'?[border(z,c,a,b,d)]:[];
 const redundant=keys=>keys.length>0&&keys.every(k=>visible.has(k));
 const editorial=scope.provider?[]:editorialExamples(scope.zips,{path:scope.path,statewide,excludeKinds,accept:r=>!redundant(editorialFacts(r))});
 for(const r of editorial)for(const k of editorialFacts(r))visible.add(k);
 const extendedFacts=({zip,kind,rows})=>['same_network','wired_wireless','wired_choices'].includes(kind)?rows.map(r=>footprint(zip,r[1],[r[0],r[2],r[3],r[4]])):kind==='upload'?rows.map(r=>speed(zip,r[1],r[0],r[3])):[];
 const extended=scope.provider||statewide?[]:extendedExamples(scope.zips,{excludeTopics,accept:r=>!redundant(extendedFacts(r))});
 // A raw ZIP detail disclosure is retained. This removes repeated selected comparisons only.
 return {matchup,providerMatchup,context,providerContrast,editorial,extended};
}
