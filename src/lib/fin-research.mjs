import { resolve } from 'node:path';
// Build-time only. Research is not the commercial catalog or address qualification.
import { readFileSync } from 'node:fs';
const profiles=JSON.parse(readFileSync(resolve(process.cwd(),'src/data/research/zip-summary.json'),'utf8'));
const technologies=['fiber','cable','fixed_wireless','dsl','satellite'];
export const technologyName=t=>({fiber:'Fiber',cable:'Cable',fixed_wireless:'Fixed wireless',dsl:'DSL',satellite:'Satellite'}[t]||t);
export function localResearch(zips,{statewide=false}={}) {
 const unique=[...new Set(zips)].filter(z=>typeof z==='string'&&/^\d{5}$/.test(z));
 const measured=unique.filter(z=>Object.hasOwn(profiles,z));
 const counts=Object.fromEntries(technologies.map(t=>[t,measured.filter(z=>profiles[z].network[t]).length]));
 const examples=statewide?[]:measured.map(z=>({zip:z,...profiles[z]})).sort((a,b)=>Number(Boolean(b.network.fiber&&b.network.cable))-Number(Boolean(a.network.fiber&&a.network.cable))||Object.keys(b.network).length-Object.keys(a.network).length||a.zip.localeCompare(b.zip)).slice(0,2);
 return {total:unique.length,measured:measured.length,counts,examples,period:'December 2025'};
}

/** Exact direct ZIP record; return a copy so callers cannot mutate the evidence store. */
export function zipResearchProfile(zip){return typeof zip==='string'&&Object.hasOwn(profiles,zip)?structuredClone(profiles[zip]):null;}
