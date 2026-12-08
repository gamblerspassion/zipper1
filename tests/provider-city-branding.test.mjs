import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {providerCityBrand} from '../src/lib/provider-city-sales.mjs';
const slugs=['att-fiber','att-air','frontier','tmobile-fiber','tmobile-5g','spectrum','xfinity','optimum','brightspeed','kinetic','verizon-fios','starlink'];
function luminance(h){const rgb=h.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;}
function ratio(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
test('all 12 provider-city themes keep WCAG AA text contrast for hero endpoints, price, CTA and tinted sections',()=>{for(const slug of slugs){const b=providerCityBrand(slug);for(const [ink,bg] of [[b.heroInk,b.hero],[b.heroInk,b.heroEnd],[b.accent,'#ffffff'],[b.actionInk,b.action],[b.accent,b.tint],['#334155',b.tint],['#17212e',b.tint]])assert.ok(ratio(ink,bg)>=4.5,`${slug}: ${ink}/${bg} ${ratio(ink,bg)}`);}});
test('branding is local to provider-city sales component; no new inputs or ordering changes',()=>{const s=readFileSync('src/components/ProviderCitySales.astro','utf8');for(const token of ['hero','hero-end','hero-ink','action','action-ink','highlight'])assert.ok(s.includes('--pcs-'+token+':'));assert.match(s,/data-signup-provider=\{signupProvider\} data-signup-plan=\{signupPlan\}/);assert.doesNotMatch(s,/<input|<form|SearchBar/);});
