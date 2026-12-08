// Accepted redesign / secure-intake checkpoint; preserve exact templates going forward.
// Historical blob preimages: address 300b491060b48079d21f2fbdc094a53ceff1efc6;
// checkout 1370631765729ba3e970fc6946118d226984cc36. These were deliberately
// superseded by Phase 2 presentation and Phase 4 minimal-intake changes.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
export function preservedPhase4Blob(path){const bytes=readFileSync(new URL('../'+path,import.meta.url));return createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');}
export function assertAcceptedCheckoutTemplates(){
 const address=readFileSync(new URL('../src/pages/check-availability.astro',import.meta.url),'utf8');
 const checkout=readFileSync(new URL('../src/components/SignUpForm.astro',import.meta.url),'utf8');
 assert.equal(preservedPhase4Blob('src/pages/check-availability.astro'),'6d405894af88eed7be1acf0fb2c9a77eb4889c0d');
 assert.equal(preservedPhase4Blob('src/components/SignUpForm.astro'),'68c1c2cd9f9b385562ee69480689e5d797c3f290');
 assert.match(address,/<SearchBar[^>]*mode="address"/);assert.match(address,/<ProviderSearch[\s\S]*?autoSearch/);assert.match(address,/<CoverageMap/);assert.match(address,/<ProviderCard/);
 for(const t of ['id="su-adult"','id="su-consent"','checkMarketSelection','lookupZip','localPlanFor','submitLead','consent_version','listed_price','listed_speed','listed_terms','receipt.status'])assert.ok(checkout.includes(t),t);
 assert.doesNotMatch(checkout,/id="su-dob"|id="su-idv"|\bssn:\s|\bdob:\s/);
}
