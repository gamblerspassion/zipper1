import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {gunzipSync} from 'node:zlib';
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const input=fs.readFileSync(path.resolve('../corrections/geographic-recovery/phase3-neighborhood-payload.txt'));
if(digest(input)!=='c87fe770e8956a14846a02d34400ad6645aab5677c23209da5e850b7f71f3947')throw Error('Neighborhood payload checksum mismatch');
const files=JSON.parse(gunzipSync(Buffer.from(input.toString('ascii'),'base64')));
if(Object.keys(files).length!==7)throw Error('Unexpected neighborhood file count');
const staged=[];
for(const [file,[before,after,b64]] of Object.entries(files)){
 if(!/^(src|tests)\//.test(file)||file.split('/').some(p=>p==='..'||p==='.')||file.includes('\\'))throw Error('Invalid source path '+file);
 const old=fs.existsSync(file)?fs.readFileSync(file):Buffer.alloc(0);
 if(digest(old)!==before)throw Error('Neighborhood source mismatch '+file);
 const updated=Buffer.from(b64,'base64');if(digest(updated)!==after)throw Error('Neighborhood result mismatch '+file);staged.push([file,updated]);
}
for(const [file,content] of staged){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,content);}
console.log('Verified and applied '+staged.length+' associated ZIP neighborhood source files.');
