/** Assign every provisionally indexable neighborhood to one existing geographic guide.
 * Use its recorded city parent only with same-state and shared ZIP evidence.
 * Otherwise use the existing statewide directory. Never infer a city from name or proximity.
 */
import {listSeoDispositions,getSeoDisposition} from './seo-publication.mjs';
import {routeScope} from './geographic-scope.mjs';
import {listTemplatePaths} from './template-market.mjs';
import {listRecoveredCityPaths} from './recovered-city-shopping.mjs';
import {listSupplementalExpansionPaths,getSupplementalExpansionFamily} from './supplemental-local.mjs';
let cache;
export function neighborhoodDirectory(){
 if(cache)return cache;
 const dispositions=listSeoDispositions(),stateByCode=new Map(),byParent=new Map(),assignments=[];
 const cityPaths=new Set([...listTemplatePaths('city'),...listRecoveredCityPaths(),...listSupplementalExpansionPaths().filter(p=>getSupplementalExpansionFamily(p)==='city')]);
 const statePaths=new Set([...listTemplatePaths('state'),...listSupplementalExpansionPaths().filter(p=>getSupplementalExpansionFamily(p)==='state')]);
 const scopes=new Map();
 const scope=p=>{if(!scopes.has(p))scopes.set(p,routeScope(p));return scopes.get(p);};
 for(const path of statePaths){const s=scope(path);if(!s||s.family!=='state'||getSeoDisposition(path)?.decision!=='INDEX')continue;if(stateByCode.has(s.state))throw Error('Duplicate state directory '+s.state);stateByCode.set(s.state,path);}
 for(const r of dispositions){
  if(r.family!=='neighborhood'||r.decision!=='INDEX')continue;
  const s=scope(r.path);if(!s||s.family!=='neighborhood'||!s.zips.length)throw Error('Missing indexable neighborhood evidence '+r.path);
  const parent=s.parent&&cityPaths.has(s.parent)?scope(s.parent):null;
  const shared=parent&&parent.family==='city'&&parent.state===s.state?s.zips.filter(z=>parent.zips.includes(z)):[];
  const cityValid=shared.length>0&&['INDEX','NOINDEX_FOLLOW'].includes(getSeoDisposition(parent.path)?.decision);
  const target=cityValid?parent.path:stateByCode.get(s.state);
  if(!target)throw Error('Missing directory for '+r.path);
  const row={path:r.path,name:s.name,state:s.state,target,kind:cityValid?'recorded-city-parent':'state-directory',sharedZipCount:cityValid?shared.length:0};
  const group=byParent.get(target)||[];group.push(row);byParent.set(target,group);assignments.push(row);
 }
 for(const rows of byParent.values())rows.sort((a,b)=>a.name.localeCompare(b.name)||a.path.localeCompare(b.path));
 cache={byParent,assignments};return cache;
}
export function neighborhoodLinks(path){return neighborhoodDirectory().byParent.get(path.replace(/\/$/,''))||[];}
export function cheapStateGuide(path){const state=routeScope(path.replace(/\/$/,''));if(state?.family!=='state'||! /^[A-Z]{2}$/.test(state.state))return null;const p='/cheap-internet/'+state.state.toLowerCase();return getSeoDisposition(p)?.family==='cheap-state'&&['INDEX','NOINDEX_FOLLOW'].includes(getSeoDisposition(p)?.decision)?p+'/':null;}
