/** Keep the approved commercial order as the default. Unknown metrics sort last. */
const metricValue=(row,key)=>{const value=Number(row[key]);return Number.isFinite(value)&&value>0?value:null;};
export function directorySelection(rows,{technology='all',metric='recommended'}={}){
 const ordered=rows.map((row,index)=>({row,index,visible:technology==='all'||String(row.types||'').split(',').includes(technology)}));
 if(['price','speed','footprint'].includes(metric))ordered.sort((a,b)=>{const x=metricValue(a.row,metric),y=metricValue(b.row,metric);if(x===null||y===null)return x===y?a.index-b.index:x===null?1:-1;return (metric==='price'?x-y:y-x)||a.index-b.index;});
 return ordered;
}
export function referenceMatches(row,{query='',technology='all'}={}){
 const term=String(query).trim().toLocaleLowerCase('en-US');return (technology==='all'||String(row.types||'').split(',').includes(technology))&&String(row.text||'').toLocaleLowerCase('en-US').includes(term);
}
