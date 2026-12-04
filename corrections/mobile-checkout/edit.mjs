import fs from 'node:fs';
import assert from 'node:assert/strict';
export const staged=new Map();
export function read(f){return staged.get(f)??fs.readFileSync(f,'utf8')}
export function edit(f,from,to){const s=read(f);assert.equal(s.split(from).length,2,'Unexpected source anchor: '+f+' '+from.slice(0,100));staged.set(f,s.replace(from,()=>to))}
export function flush(){for(const [f,s] of staged)fs.writeFileSync(f,s);console.log('Applied checkout overlay to '+staged.size+' files.')}
