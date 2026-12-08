/** Metadata derived from the same route market used for visible page content. */
import {getTemplateMarket,listTemplatePaths} from './template-market.mjs';
import {getRouteRecord} from './geographic-routes.mjs';
import {offerSummary,formatMarketPrice} from './market-view.mjs';
function describe(path:string,label:string,kind:string){
 const m=getTemplateMarket(path);const s=m?offerSummary(m.providers):null;
 const title=kind+' '+label;
 const names=m?.providers.slice(0,3).map((p:any)=>p.name).join(', ');
 const intro=names?'Compare '+names+(m.providers.length>3?' and other partners':'')+' in '+label+'.':'Explore internet options in '+label+'.';
 const price=s?.lowest!=null?' Listed from '+formatMarketPrice(s.lowest)+' where eligible.':'';
 return {title,description:intro+price+' Check service and offer terms at your address.',h1Prefix:kind};
}
export function buildStateMeta(pagePath:string,state:string){return describe(pagePath,state,'Internet Providers in');}
export function buildCityMeta(pagePath:string,city:string,stateAbbr:string,stateFull:string){return describe(pagePath,city+', '+(stateFull||stateAbbr),'Internet Providers in');}
export function buildZipMeta(pagePath:string,zip:string,city:string,stateAbbr:string,stateFull:string){return describe(pagePath,zip+' — '+city+', '+stateAbbr,'Internet Providers in ZIP');}
export function buildNeighborhoodMeta(pagePath:string,neighborhood:string,stateAbbr:string,parentCity:string){return describe(pagePath,neighborhood+', '+parentCity+', '+stateAbbr,'Internet Options in');}
export function buildCheapStateMeta(pagePath:string,state:string){const abbr=pagePath.split('/').filter(Boolean).at(-1)?.toUpperCase();const route=listTemplatePaths('state').find((p:string)=>getRouteRecord(p)?.state===abbr);return describe(route||pagePath,state,'Affordable Internet in');}
