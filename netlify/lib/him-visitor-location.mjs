/** Netlify-provided approximate visitor city/region; no IP or GPS coordinates returned. */
const label=value=>typeof value==='string'?value.trim().replace(/[\r\n\x00-\x1f]/g,'').slice(0,70):'';
export function visitorCityRegion(geo={}) {
 const subdivision=geo.subdivision||{};
 const region=label(subdivision.name||subdivision.code||(typeof subdivision==='string'?subdivision:''));
 const city=label(geo.city);
 const place=[...new Set([city,region].filter(Boolean))].join(', ');
 if(place)return place;
 // A country-level fallback is honest when Netlify does not resolve a city.
 const country=geo.country||{};
 return label(country.name||country.code||(typeof country==='string'?country:''));
}
