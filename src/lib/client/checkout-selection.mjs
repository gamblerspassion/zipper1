/** Exact catalog selection; never substitute another speed tier or provider. */
import {isDirectHandoff} from '../provider-handoff.mjs';
export function findExactPlan(plans,name){return typeof name==='string'&&name?plans.find(p=>p.name===name)??null:null;}
export function checkMarketSelection(market,slug,plan){
 if(isDirectHandoff(slug))return {ok:false,reason:'Order this service directly with Starlink.'};
 if(slug==='other')return {ok:true};
 if(!market)return {ok:false,reason:'ZIP results could not be confirmed. Check your ZIP and try again.'};
 const provider=[...market.providers,...(market.wirelessOptions??[])].find(p=>p.slug===slug);
 if(!provider)return {ok:false,reason:'This provider is not listed for your service ZIP. Go back and choose another option or Not sure yet.'};
 if(!findExactPlan(provider.offers,plan))return {ok:false,reason:'This plan is not listed for your service ZIP. Go back and choose a listed option or Not sure yet.'};
 return {ok:true};
}
