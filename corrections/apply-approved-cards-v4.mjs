import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const edits=JSON.parse(fs.readFileSync('../corrections/approved-cards-v4.json','utf8'));
const staged=[];
if(Object.keys(edits).length!==26)throw Error('Wrong number of approved changes');
for(const [file,[before,after,change]] of Object.entries(edits)){
 if(!/^(src|scripts)\//.test(file)||file.includes('..'))throw Error('Invalid approved path');
 const original=fs.existsSync(file)?fs.readFileSync(file):Buffer.alloc(0);
 if(digest(original)!==before)throw Error('Approved source baseline mismatch: '+file);
 let updated;
 if(typeof change==='string')updated=Buffer.from(change,'utf8');
 else{const parts=[];let last=0;for(const [start,end,insert] of change){if(start<last||end<start||end>original.length)throw Error('Invalid edit: '+file);parts.push(original.subarray(last,start),typeof insert==='string'?Buffer.from(insert,'utf8'):Buffer.from(insert.b64,'base64'));last=end;}parts.push(original.subarray(last));updated=Buffer.concat(parts);}
 if(digest(updated)!==after)throw Error('Approved result mismatch: '+file);
 staged.push([file,updated]);
}
for(const [file,content] of staged){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,content);}
console.log('Verified 26 approved Order Now and Network Reports source files; no other source changes.');
