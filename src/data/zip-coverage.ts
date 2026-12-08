import {getZipEvidence,listZipCodes} from '../lib/commercial-market.mjs';
export interface ZipCoverageEntry {id:string;fiber:boolean;tier?:string;region?:string;}
const ids:Record<string,string>={'att-fiber':'att','tmobile-fiber':'tmobile'};
export const zipCoverage:Record<string,ZipCoverageEntry[]> = Object.fromEntries(listZipCodes().map((zip:string)=>[zip,getZipEvidence(zip).map((p:{slug:string;technologies:string[]})=>({id:ids[p.slug]||p.slug,fiber:p.technologies.includes('fiber')}))]));
