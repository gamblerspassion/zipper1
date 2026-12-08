/** Provider-city presentation only. Never controls provider eligibility, prices or checkout. */
import {providerHandoffUrl} from './provider-handoff.mjs';
import {offerDownloadLabel,offerUploadLabel} from './offer-speed.mjs';
// Brand-inspired presentation tokens; not a representation of formal brand approval.
// heroInk and actionInk are intentionally independent of decorative brand colors.
const themes=Object.freeze({
 'att-fiber':['#005a9c','#e7f7ff','Fiber internet','Fiber speed for streaming, working and gaming','#00a8e0','#c4efff','#092b4b','#005a9c','#ffffff','#ffffff'],
 'att-air':['#005a9c','#e7f7ff','Fixed wireless internet','Home internet without a wired connection','#00a8e0','#c4efff','#092b4b','#005a9c','#ffffff','#ffffff'],
 'frontier':['#b70025','#fff0f3','Fiber internet','Power your home with fast fiber internet','#d50029','#a90024','#ffffff','#b70025','#ffffff','#00d6ef'],
 'tmobile-fiber':['#a9005b','#fff0f7','Fiber internet','Fiber speed for your connected home','#e20074','#191219','#ffffff','#a9005b','#ffffff','#ff53ac'],
 'tmobile-5g':['#a9005b','#fff0f7','Home internet','Wireless home internet, made simple','#e20074','#191219','#ffffff','#a9005b','#ffffff','#ff53ac'],
 'spectrum':['#005a9c','#eaf6ff','Home internet','Fast internet for the way you connect','#005a9c','#003355','#ffffff','#005a9c','#ffffff','#50d5ff'],
 'xfinity':['#5c229e','#f5efff','Home internet','Internet for streaming, gaming and more','#6232b3','#23123f','#ffffff','#5c229e','#ffffff','#c6a3ff'],
 'optimum':['#07519a','#edf6ff','Home internet','Find a plan for your connected home','#064681','#032c57','#ffffff','#07519a','#ffffff','#ff9d40'],
 'brightspeed':['#26231d','#fff7c0','Fiber internet','A brighter way to connect with fiber','#ffdf00','#ffe75c','#202018','#222222','#ffffff','#f58a24'],
 'kinetic':['#17533e','#eff8ed','Fiber internet','Connect your home with fiber speed','#133f36','#102b28','#ffffff','#17533e','#ffffff','#e6ff32'],
 'verizon-fios':['#b00020','#fff1ef','Fiber internet','Fiber speed for your connected home','#c90024','#96001b','#ffffff','#b00020','#ffffff','#ffd65b'],
 'starlink':['#24282d','#f2f3f5','Satellite internet','Stay connected beyond wired networks','#15171a','#30353b','#ffffff','#22262b','#ffffff','#c1c9d1']
});
export const providerCityBrand=(slug)=>{const b=themes[slug];if(!b)throw Error('Unconfigured provider-city brand: '+slug);const [accent,tint,technology,benefit,hero,heroEnd,heroInk,action,actionInk,highlight]=b;return {accent,tint,technology,benefit,hero,heroEnd,heroInk,action,actionInk,highlight};};
export function providerCitySales(provider){
 const brand=providerCityBrand(provider.slug);
 const handoff=providerHandoffUrl(provider.slug);
 const plans=provider.offers.map(o=>({offer:o,download:offerDownloadLabel(o),upload:offerUploadLabel(o),href:handoff||'#get-connected',signupProvider:handoff?undefined:provider.slug,signupPlan:handoff?undefined:o.name,handoff:handoff?provider.slug:undefined}));
 const priced=plans.filter(x=>typeof x.offer.monthlyPrice==='number'&&Number.isFinite(x.offer.monthlyPrice)&&x.offer.monthlyPrice>0);
 const lowest=priced.reduce((a,b)=>!a||b.offer.monthlyPrice<a.offer.monthlyPrice?b:a,null);
 const benefits=provider.technologies.includes('fiber')?['Fiber tiers where eligible','Compare download and upload speeds','Choose the speed for your home']:provider.slug==='starlink'?['Satellite connection','Compare residential tiers','Order directly with Starlink']:provider.technologies.includes('5g')?['Wireless home connection','Compare typical speed ranges','Confirm address eligibility']:['Home internet plans','Compare speed and price','Confirm service at your address'];
 return {...brand,plans,lowest,benefits,href:handoff||'#get-connected',signupProvider:handoff?undefined:provider.slug,handoff:handoff?provider.slug:undefined};
}
