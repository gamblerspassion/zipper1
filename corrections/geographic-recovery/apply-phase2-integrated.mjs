import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const folder=path.resolve('../corrections/geographic-recovery');
const manifestBytes=fs.readFileSync(path.join(folder,'phase2-integrated-manifest.txt'));
if(digest(manifestBytes)!=='0dbc16327e8c7a444a41615cdda1e934634ada92e658ed1ffcc6266b9ca434be')throw Error('Geographic integration manifest mismatch');
const manifest=JSON.parse(manifestBytes);
if(manifest.base!=='edda07616214c96d424d6044eb359c596a4e0084'||manifest.count!==25||Object.keys(manifest.parts).length!==2)throw Error('Incorrect geographic integration baseline');
const edits=new Map();
for(const [name,sha] of Object.entries(manifest.parts)){
 if(!/^phase2-integrated-\d{2}\.txt$/.test(name))throw Error('Invalid part name');
 const bytes=fs.readFileSync(path.join(folder,name));if(digest(bytes)!==sha)throw Error('Geographic part mismatch: '+name);
 for(const [file,edit] of Object.entries(JSON.parse(bytes))){if(edits.has(file)||!/^(src|tests)\//.test(file)||file.split('/').some(p=>p==='..'||p==='.')||file.includes('\\'))throw Error('Invalid path: '+file);edits.set(file,edit);}
}
if(edits.size!==manifest.count)throw Error('Unexpected geographic edit count');
const staged=[];
for(const [file,[before,after,changes]] of edits){
 const original=fs.existsSync(file)?fs.readFileSync(file):Buffer.alloc(0);
 if(digest(original)!==before)throw Error('Geographic source mismatch: '+file);
 const parts=[];let last=0;
 for(const [start,end,insert] of changes){if(!Number.isInteger(start)||!Number.isInteger(end)||start<last||end<start||end>original.length)throw Error('Invalid edit: '+file);parts.push(original.subarray(last,start),typeof insert==='string'?Buffer.from(insert,'utf8'):Buffer.from(insert.b64,'base64'));last=end;}
 parts.push(original.subarray(last));const updated=Buffer.concat(parts);
 if(digest(updated)!==after)throw Error('Geographic result mismatch: '+file);
 staged.push([file,updated]);
}
for(const [file,updated] of staged){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,updated);}
console.log(`Verified and applied ${staged.length} geographic routing/content source files on exact approved card release.`);
