import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {gunzipSync} from 'node:zlib';
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const folder=path.resolve('../corrections/geographic-recovery');
const load=(name,sha)=>{if(!/^phase3-expansion-[a-z0-9-]+\.txt$/.test(name))throw Error('Invalid expansion part');const b=fs.readFileSync(path.join(folder,name));if(digest(b)!==sha)throw Error('Expansion part mismatch '+name);return b;};
const manifest=JSON.parse(load('phase3-expansion-manifest.txt','08cfc4d20807d7f82186c3f51431c7ca46df33c36c9b7c05d6fef433bddae838'));
if(manifest.base!=='4cfaa3f8dd37ac0a65824a435dbd56cdf7322707'||manifest.count!==11)throw Error('Unexpected expansion baseline');
const payload=Buffer.concat(Object.entries(manifest.parts).map(([name,sha])=>load(name,sha)));
if(digest(payload)!==manifest.payloadSha256)throw Error('Expansion payload mismatch');
const files=JSON.parse(gunzipSync(Buffer.from(payload.toString('ascii'),'base64')));
if(Object.keys(files).length!==manifest.count)throw Error('Unexpected expansion file count');
const staged=[];
for(const [file,[before,after,b64]] of Object.entries(files)){
 if(!/^(src|tests)\//.test(file)||file.split('/').some(p=>p==='..'||p==='.')||file.includes('\\'))throw Error('Invalid source path '+file);
 const original=fs.existsSync(file)?fs.readFileSync(file):Buffer.alloc(0);
 if(digest(original)!==before)throw Error('Expansion source preimage mismatch '+file);
 const updated=Buffer.from(b64,'base64');if(digest(updated)!==after)throw Error('Expansion result mismatch '+file);staged.push([file,updated]);
}
for(const [file,content] of staged){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,content);}
console.log('Verified and applied '+staged.length+' locality expansion source files.');
