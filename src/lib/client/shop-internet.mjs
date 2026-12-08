import {readServiceLocation,rememberServiceQuery} from './service-location.mjs';
import {zipResultsUrl} from './zip-routing.mjs';
import {resolveZipShoppingUrl} from './static-market.mjs';
const valid=z=>typeof z==='string'&&/^\d{5}$/.test(z);
export function selectedShopZip(path,query,saved){const explicit=new URLSearchParams(query).get('zip');if(valid(explicit))return explicit;const zip=path.match(/\/zip\/(\d{5})(?:\/|$)/)?.[1];if(valid(zip))return zip;return !path.startsWith('/internet-providers/')&&valid(saved)?saved:null;}
export function initShopInternet({doc=document,win=window,navigate=url=>win.location.assign(url),resolve=resolveZipShoppingUrl}={}){
 const dialog=doc.getElementById('shop-internet-dialog');
 const locationButton=doc.querySelector('[data-shop-location]');
 const zipInput=doc.getElementById('shop-zip');
 const currentZip=()=>{const root=doc.getElementById('ps-root');if(root?.querySelector('[data-zip-not-found]'))return null;return selectedShopZip(win.location.pathname,win.location.search,readServiceLocation()?.zip);};
 const refreshLocation=()=>{const zip=currentZip();for(const link of doc.querySelectorAll('a[data-shop-internet]'))link.setAttribute('href',zip?zipResultsUrl(zip):'/zip-results/');if(zip)void resolve(zip).then(url=>{if(url&&currentZip()===zip)for(const link of doc.querySelectorAll('a[data-shop-internet]'))link.setAttribute('href',url);});if(locationButton){locationButton.hidden=!zip;locationButton.textContent=zip||'';locationButton.setAttribute('aria-label',zip?'Change shopping ZIP '+zip:'Change shopping ZIP');}const drawerInput=doc.getElementById('drawer-zip-input');if(drawerInput&&(!drawerInput.value||drawerInput.value===drawerInput.dataset.prefilledZip)){drawerInput.value=zip||'';drawerInput.dataset.prefilledZip=zip||'';}};
 const openChange=()=>{if(!dialog?.showModal)return false;if(zipInput)zipInput.value=currentZip()||'';dialog.showModal();zipInput?.focus();zipInput?.select();return true;};
 locationButton?.addEventListener('click',openChange);
 win.addEventListener('ps:results',refreshLocation);win.addEventListener('pageshow',refreshLocation);refreshLocation();
 let navigationSequence=0;const goShop=async zip=>{if(!valid(zip))return;const seq=++navigationSequence;rememberServiceQuery(zip,{preserveSameZip:true});const url=await resolve(zip);if(seq===navigationSequence&&url)navigate(url);};
 doc.addEventListener('click',e=>{const link=e.target?.closest?.('a[data-shop-internet]');if(!link||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;if(openChange())e.preventDefault();});
 doc.getElementById('shop-dialog-close')?.addEventListener('click',()=>dialog?.close());
 dialog?.querySelector('form')?.addEventListener('submit',e=>{e.preventDefault();goShop(doc.getElementById('shop-zip')?.value);});
 return goShop;
}
