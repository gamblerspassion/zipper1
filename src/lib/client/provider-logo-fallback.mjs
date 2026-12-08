import {brandForImagePath,logoDevFallback,initialsLogo} from '../provider-branding.mjs';
/** One delegated listener for static pages and dynamically inserted ZIP/order images. */
export function installProviderLogoFallback(doc,token){
 const attempted=new WeakMap();
 function recover(img){
  if(img?.tagName!=='IMG')return;
  const raw=img.getAttribute('src');if(!raw)return;
  let url;try{url=new URL(raw,doc.baseURI);}catch{return;}
  const prior=attempted.get(img);
  if(prior&&raw===prior.remote){img.src=initialsLogo(prior.brand);attempted.delete(img);return;}
  if(url.origin!==new URL(doc.baseURI).origin)return;
  const brand=brandForImagePath(url.pathname);if(!brand)return;
  const remote=logoDevFallback(brand,token);
  if(remote){attempted.set(img,{remote,brand});img.src=remote;}else{attempted.delete(img);img.src=initialsLogo(brand);}
 }
 doc.addEventListener('error',e=>recover(e.target),true);
 // Catch any image that completed before the deferred script was loaded.
 for(const img of doc.images)if(img.complete&&!img.naturalWidth)recover(img);
}
