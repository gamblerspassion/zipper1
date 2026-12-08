import { resolve } from 'node:path';
/** Compare the lowest listed state-associated wired example with historical ACS household income. */
import {readFileSync} from 'node:fs';
import {homeStateDirectory} from './homepage-shopping.mjs';
import {getStateMarket} from './commercial-market.mjs';
import {offerSummary} from './market-view.mjs';
export const incomeData=JSON.parse(readFileSync(resolve(process.cwd(),'src/data/research/acs-2024-state-income.json'),'utf8'));
export function affordabilityReport(names={}){const rows=homeStateDirectory(names).map(st=>{const income=incomeData.rows[st.abbr];if(!income||income.median<=0)throw Error('Missing ACS estimate '+st.abbr);const market=getStateMarket(st.abbr);const s=offerSummary(market?.providers||[]);const p=s.cheapest;const price=s.lowest;return {...st,...income,price,provider:p?.name||null,slug:p?.slug||null,scope:p?.startingPriceScope||null,terms:p?.startingPriceNote||null,ratio:price===null?null:price*1200/income.median};});const priced=rows.filter(r=>r.ratio!==null).sort((a,b)=>b.ratio-a.ratio||a.abbr.localeCompare(b.abbr));return {rows,priced,highest:priced.slice(0,5),lowest:priced.slice(-5).reverse(),unpriced:rows.length-priced.length,average:priced.length?priced.reduce((s,r)=>s+r.price,0)/priced.length:null};}
