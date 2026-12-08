import {normalize} from './additional-provider-model.mjs';
// Lossless projection for the existing card model, not a replacement for detailed research.
export const SNAPSHOT='2025-12-31';
export function projectCardInputs(record,catalog){
 return (record?.network||[]).filter(n=>n[7]===SNAPSHOT&&typeof n[5]==='number'&&Number.isFinite(n[5])&&n[5]>0&&(catalog.get(normalize(n[0]))||catalog.get(normalize(n[1])))?.url).map(n=>[n[0],n[1],n[3],n[4],n[5]]);
}
export function expandCardInputs(rows){
 return {network:(rows||[]).map(([a,b,c,d,e])=>[a,b,null,c,d,e,null,SNAPSHOT])};
}
