/** Local-first consumer artwork, adapted from FIN's reviewed Logo.dev identities.
 * This is visual enrichment only; never determines availability, partner status or rank.
 * No fuzzy-name lookups and no secret API credentials. */
// Publishable CDN key only, already exposed by design in FIN; never use a REST secret.
export const LOGO_DEV_PUBLISHABLE_KEY = 'pk_eb3jzanIR3GIu5laNBPhxQ';
const brands=Object.freeze({
 'tmobile-fiber':['tmobile-fiber','t-mobile.com','T-Mobile Fiber'],
 frontier:['frontier','frontier.com','Frontier'], kinetic:['kinetic','gokinetic.com','Kinetic'],
 'att-fiber':['att-fiber','att.com','AT&T Fiber'], brightspeed:['brightspeed','brightspeed.com','Brightspeed'],
 'verizon-fios':['verizon','verizon.com','Verizon Fios'], spectrum:['spectrum','spectrum.com','Spectrum'],
 optimum:['optimum','optimum.com','Optimum'], xfinity:['xfinity','xfinity.com','Xfinity'],
 'tmobile-5g':['tmobile-5g','t-mobile.com','T-Mobile Home Internet'],
 'att-air':['att-air','att.com','AT&T Internet Air'], starlink:['starlink','starlink.com','Starlink'],
});
const aliases=Object.freeze({att:'att-fiber',tmobile:'tmobile-fiber',metronet:'tmobile-fiber','t-mobile-fiber':'tmobile-fiber',verizon:'verizon-fios','att-internet-air':'att-air'});
const byPath=new Map();for(const [slug,[art]] of Object.entries(brands)){for(const ext of ['png','webp'])byPath.set(`/${art}-logo.${ext}`,slug);}
for(const ext of ['webp','png'])byPath.set(`/metronet-logo.${ext}`,'tmobile-fiber');
export function brandForSlug(slug){const key=aliases[slug]||slug;return Object.hasOwn(brands,key)?brands[key]:null;}
export function localProviderLogo(slug,existing=null){const b=brandForSlug(slug);return b?`/${b[0]}-logo.webp`:existing;}
export function brandForImagePath(path){const slug=byPath.get(path);return slug?brands[slug]:null;}
export function logoDevFallback(brand,token){if(!brand||!/^pk_[A-Za-z0-9_-]{12,}$/.test(String(token||'')))return '';const q=new URLSearchParams({token,size:'128',format:'webp',fallback:'404'});return `https://img.logo.dev/${brand[1]}?${q}`;}
export function initialsLogo(brand){const text=brand[2].split(/\s+/).slice(0,2).map(s=>s[0]).join('').replace(/[^A-Za-z0-9]/g,'').toUpperCase()||'ISP';return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 80"><rect width="128" height="80" rx="10" fill="#f1f5f9"/><text x="64" y="46" text-anchor="middle" fill="#334155" font-family="sans-serif" font-size="24" font-weight="700">${text}</text></svg>`);}
