import assert from 'node:assert/strict';
import {read,edit,flush} from './edit.mjs';
const f='src/components/SignUpForm.astro';
edit(f,'<div class="su-page" data-page="1">','<div class="su-page" data-page="1">\n        <div class="su-field i4a-order-zip" id="su-order-zip-field" hidden><label class="su-label" for="su-order-zip">Service ZIP code</label><div class="i4a-order-zip-row"><input class="su-input" id="su-order-zip" inputmode="numeric" maxlength="5" pattern="[0-9]{5}" autocomplete="postal-code" placeholder="Enter ZIP code"/><button type="button" id="su-order-zip-go" class="su-btn su-btn-primary">Find Plans</button></div><p id="su-order-zip-status" role="status" class="su-field-hint"></p></div>');
edit(f,'import {serviceLocationForZip,clearServiceLocation,selectSignupZip}','import {serviceLocationForZip,clearServiceLocation,selectSignupZip,readServiceLocation}');
edit(f,'  let requestSequence=0;',"  let requestSequence=0;\n  let directOrder=false,directReady=false,receiptLocked=false;");
edit(f,'  function isStepOneValid(): boolean {\n    if (!providerSelect.value) return false;','  function isStepOneValid(): boolean {\n    if (directOrder&&!directReady) return false;\n    if (!providerSelect.value) return false;');
edit(f,'submitBtn.disabled = !stepThreeReady;','submitBtn.disabled = receiptLocked||!stepThreeReady;');
edit(f,'  function openModal(providerSlug?: string, planName?: string, catalog?: PartnerInfo[], serviceZip?: string) {','  function openModal(providerSlug?: string, planName?: string, catalog?: PartnerInfo[], serviceZip?: string, fromDirect=false) {\n    directOrder=fromDirect;directReady=fromDirect&&Boolean(serviceZip);receiptLocked=false;');
edit(f,'    resetFormState();\n    if(serviceZip)', '    resetFormState();\n    document.getElementById("su-order-zip-field")!.hidden=!fromDirect;\n    (document.getElementById("su-order-zip") as HTMLInputElement).value=serviceZip||"";\n    (document.getElementById("su-order-zip-go") as HTMLButtonElement).disabled=false;\n    document.getElementById("su-order-zip-status")!.textContent="";\n    if(fromDirect&&!serviceZip)providerField.style.display="none";\n    if(serviceZip)');
edit(f,"    modal.classList.add('open');","    modal.classList.add('open');\n    document.body.classList.add('i4a-checkout-open');");
edit(f,"    modal.classList.remove('open');","    modal.classList.remove('open');\n    directOrder=false;directReady=false;\n    document.body.classList.remove('i4a-checkout-open');");
edit(f,'    planDetailsEl.innerHTML = html;','    planDetailsEl.innerHTML = html;\n    const summaryLabel=document.createElement("div");summaryLabel.className="i4a-plan-eyebrow";summaryLabel.textContent="Selected plan · "+(partners.find(p=>p.slug===providerSelect.value)?.name||"Internet service");planDetailsEl.prepend(summaryLabel);');
const old="    const zip=selectSignupZip(target.dataset.marketZip,document.getElementById('ps-root')?.dataset.selectedZip,modal.dataset.serviceZip,new URLSearchParams(location.search).get('zip'));";
edit(f,old,old+"\n    if(target.hasAttribute('data-direct-order')){openModal(undefined,undefined,[],undefined,true);const initial=zip||location.pathname.match(/\\/zip\\/(\\d{5})(?:\\/|$)/)?.[1]||readServiceLocation()?.zip;if(initial){(document.getElementById('su-order-zip') as HTMLInputElement).value=initial;void loadDirectZip();}else(document.getElementById('su-order-zip') as HTMLInputElement).focus();return;}");
edit(f,'  // Close handlers\n',[
"  async function loadDirectZip(){",
"    if(!directOrder)return;",
"    const input=document.getElementById('su-order-zip') as HTMLInputElement,button=document.getElementById('su-order-zip-go') as HTMLButtonElement,status=document.getElementById('su-order-zip-status')!;",
"    const zip=input.value.trim();if(!/^\\d{5}$/.test(zip)){status.textContent='Enter your five-digit ZIP code.';return;}",
"    const seq=++requestSequence;directReady=false;providerField.style.display='none';refreshButtonStates();button.disabled=true;status.textContent='Finding plans…';",
"    try{const m=await lookupZip(zip);if(seq!==requestSequence||!directOrder)return;if(!m){status.textContent='Enter a valid service ZIP code.';return;}const catalog=toSignupCatalog([...(m.providers??[]),...(m.wirelessOptions??[])].filter(p=>Object.hasOwn(allProviders,p.slug)));openModal(undefined,undefined,catalog,zip,true);status.textContent=catalog.length?'Choose your provider and plan.':'Choose agent-assisted plan selection.';}",
"    catch{if(seq===requestSequence)status.textContent='Please try your ZIP again.';}finally{if(seq===requestSequence)button.disabled=false;}",
"  }",
"  document.getElementById('su-order-zip-go')?.addEventListener('click',()=>void loadDirectZip());",
"  document.getElementById('su-order-zip')?.addEventListener('input',()=>{if(!directOrder)return;requestSequence++;directReady=false;providerField.style.display='none';providerSelect.value='';updateProviderUI('');(document.getElementById('su-order-zip-go') as HTMLButtonElement).disabled=false;refreshButtonStates();});",
"  document.getElementById('su-order-zip')?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();void loadDirectZip();}});",
"  document.getElementById('su-done')?.addEventListener('click',closeModal);",
"  // Close handlers",""].join('\n'));
edit(f,'<option value="other">Other / Not sure yet</option>','<option value="other">Help me choose a plan</option>');
edit(f,"new Option('Other / Not sure yet','other')","new Option('Help me choose a plan','other')");
edit(f,"provider: providerSelect.options[providerSelect.selectedIndex]?.text || '',","provider: providerSelect.value==='other'?'Other / Not sure yet':(providerSelect.options[providerSelect.selectedIndex]?.text||''),");
edit(f,'<div class="su-success" id="su-success" style="display:none;">','<div class="su-success i4a-receipt" id="su-success" style="display:none;">');
const begin=read(f).indexOf('<h3 class="su-title" id="su-receipt-title"');
const end=read(f).indexOf('\n    </div>',begin);
assert(begin>0&&end>begin&&read(f).slice(begin,end).includes('What happens next:'));
edit(f,read(f).slice(begin,end),'<h3 class="su-title" id="su-receipt-title" role="status">Order Request Received!</h3>\n      <p class="su-subtitle" id="su-success-msg">Thank you for choosing Internet 4 ALL. An agent will contact you shortly to finalize your order and coordinate installation.</p>\n      <div id="su-receipt-summary" class="i4a-receipt-summary"></div>\n      <div class="i4a-reference"><span>Order reference</span><p id="su-order-ref" class="su-order-ref"></p></div>\n      <button type="button" class="su-btn su-btn-primary i4a-receipt-done" id="su-done">Done</button>');
edit(f,"    successEl.style.display = step > totalSteps ? '' : 'none';","    successEl.style.display = step > totalSteps ? '' : 'none';\n    document.getElementById('su-header')!.style.display=step>totalSteps?'none':'';");
edit(f,'if (submitting || currentStep!==3 || now-lastSubmitTime<10000) return;','if (submitting || receiptLocked || currentStep!==3 || now-lastSubmitTime<10000) return;');
const rstart=read(f).indexOf("    if(receipt.status==='not_sent')throw");
const rend=read(f).indexOf('    goToStep(totalSteps + 1);',rstart);
assert(rstart>0&&rend>rstart);
edit(f,read(f).slice(rstart,rend),"    if(receipt.status==='not_sent')throw new Error('Please try again. Your details are saved in this form.');\n    if(receipt.status!=='acknowledged'){receiptLocked=true;throw new Error('Contact our team to complete your request. Reference: '+orderRef);}\n    clearServiceLocation();\n    const selected=partners.find(p=>p.slug===providerSelect.value);\n    const summary=document.getElementById('su-receipt-summary')!;\n    summary.replaceChildren();\n    if(selected?.logo){const img=document.createElement('img');img.src=selected.logo;img.alt=selected.name;summary.append(img);}\n    const name=document.createElement('strong');name.textContent=selected?.name||reqProviderInput.value||'Internet service';summary.append(name);\n    const plan=document.createElement('span');plan.textContent=planSelect.value||'Agent-assisted plan selection';summary.append(plan);\n    if(confirmedOffer?.price!=null){const price=document.createElement('strong');price.className='i4a-receipt-price';price.textContent='$'+confirmedOffer.price.toFixed(2)+'/mo';summary.append(price);}\n    if(submitInner)submitInner.textContent='Request received';\n    trackOrderStage('generate_lead');\n");
edit(f,'if(submitBtn)submitBtn.disabled=!isStepThreeValid();','if(submitBtn)submitBtn.disabled=receiptLocked||!isStepThreeValid();');
edit(f,"if (submitBtn) submitBtn.disabled = !checked;","if (submitBtn) submitBtn.disabled = receiptLocked||!checked;");
flush();
