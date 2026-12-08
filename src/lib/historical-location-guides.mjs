import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {getLegacyDisposition} from './geographic-routes.mjs';
import {isFinalTargetExpansion} from './phase3-dispositions.mjs';
import {getZipMarket,getZipEvidence,getCommercialProviders} from './commercial-market.mjs';
const baselineData=JSON.parse(readFileSync(resolve('src/data/geography/historical-location-guides.json'),'utf8'));
const priorityData=JSON.parse(readFileSync(resolve('src/data/geography/priority-route-overlay.json'),'utf8')).guides;
for(const p of Object.keys(priorityData))if(Object.hasOwn(baselineData,p))throw Error('Priority guide overlaps baseline '+p);
const data={...baselineData,...priorityData};
const names=new Map(getCommercialProviders().map(p=>[p.slug,p.name]));
const same=(a,b)=>[...a].sort().join('|')===[...b].sort().join('|');
for(const [path,v] of Object.entries(data)){const old=getLegacyDisposition(path);if(!old||old[0]!==v.family||!same([...v.zips,...v.missingPostal],old[3].split(';'))||v.zips.some(z=>getZipMarket(z)?.state!==v.state)||v.missingPostal.some(z=>getZipMarket(z)!==null))throw Error('Invalid historical location guide '+path);}
export function listBaselineHistoricalLocationPaths(){return Object.keys(baselineData).filter(p=>!isFinalTargetExpansion(p));}
export function listPriorityLocationPaths(){return Object.keys(priorityData);}
export function listHistoricalLocationPaths(){return [...listBaselineHistoricalLocationPaths(),...listPriorityLocationPaths()];}
export function historicalLocationScope(path){const v=Object.hasOwn(data,path)?data[path]:null;return v?{name:v.name,state:v.state,family:v.family,zips:[...v.zips],missingPostalCount:v.missingPostal.length}:null;}
export function historicalLocationGuide(path){const v=data[path];if(!v)return null;return {name:v.name,state:v.state,family:v.family,missingPostalCount:v.missingPostal.length,rows:v.zips.map(zip=>({zip,providers:getZipEvidence(zip).map(p=>({name:names.get(p.slug),technologies:p.technologies}))}))};}
