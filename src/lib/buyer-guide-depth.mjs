import { resolve } from 'node:path';
/** Topic-specific shopping decisions, keyed to the preserved guide identity. */
import {readFileSync} from 'node:fs';
import {nationalIntelligence} from './geographic-intelligence.mjs';
import {listZipCodes} from './commercial-market.mjs';
import {extendedCase} from './fin-extended.mjs';
const modules=JSON.parse(readFileSync(resolve(process.cwd(),'src/data/buyer-guide-depth.json'),'utf8'));
const countLabels={fiber25:'an individual fiber network reports at least 25% of source locations',cable25:'an individual cable network reports at least 25% of source locations',fiberCable25:'both fiber and cable have individual network reports meeting the 25% footprint threshold',wireless25:'an individual fixed wireless network reports at least 25% of source locations',wirelessOnly25:'fixed wireless reaches the 25% footprint threshold without fiber, cable or DSL reaching that same threshold',gigEvidence:'a fiber or cable reporting network has a positive 1,000 Mbps download threshold location count',dsl_alternative:'the recovered research contains a DSL and faster-alternative speed comparison',upload:'the recovered research contains a comparison of reported upload ceilings'};
const topics={fiber:['fiber25','gigEvidence'],cable:['cable25','fiberCable25'],dsl:['dsl_alternative'],'fixed-wireless':['wireless25','wirelessOnly25'],'5g':['wireless25'],rural:['wirelessOnly25'],'large-households':['gigEvidence'],'work-from-home':['upload']};
const fmt=n=>n.toLocaleString('en-US');
const extraCounts=new Map();
function researchCount(s,key){if(key!=='dsl_alternative'&&key!=='upload')return s[key];if(!extraCounts.has(key))extraCounts.set(key,listZipCodes().filter(zip=>extendedCase(zip,key)).length);return extraCounts.get(key);}
export function guideDepth(title){const g=modules[title];if(!g)throw Error('Unmapped buyer guide: '+title);const keys=topics[g.slug]||[];let research=null;
 if(keys.length){const s=nationalIntelligence().aggregate.network.thresholds;research={period:'December 2025',denominator:s.direct,rows:keys.map(key=>{const count=researchCount(s,key);if(!Number.isInteger(count)||count<0||count>s.direct)throw Error('Invalid research count: '+key);return {key,count,text:`In ${fmt(count)} of ${fmt(s.direct)} ZIP areas with direct research, ${countLabels[key]}.`};})};}
 return {...g,research};}
