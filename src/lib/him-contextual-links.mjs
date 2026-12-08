/** Group actual neighboring ZIP observations by canonical guide; fallback ZIP actions are utility only.
 * Shared ZIP-edge count is evidence of adjacency, not geographic distance. */
export function selectBorderingDestinations(candidates,{limit=6,exclude=[]}={}){
 const blocked=new Set(exclude.filter(Boolean)),groups=new Map();
 for(const row of candidates){
  if(row.guidePath&&blocked.has(row.guidePath))continue;
  const key=row.guidePath||'lookup:'+row.zip;
  const group=groups.get(key)||{total:0,best:row};
  group.total+=row.count;
  if(row.count>group.best.count||(row.count===group.best.count&&row.zip<group.best.zip))group.best=row;
  groups.set(key,group);
 }
 return [...groups.values()].sort((a,b)=>Number(!!b.best.guidePath)-Number(!!a.best.guidePath)||
  b.total-a.total||a.best.zip.localeCompare(b.best.zip))
  .slice(0,Math.max(0,Math.min(6,limit))).map(({best,total})=>({...best,sharedZipEdges:total}));
}
