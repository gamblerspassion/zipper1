import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {gunzipSync} from 'node:zlib';
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const input=fs.readFileSync(path.resolve('../corrections/geographic-recovery/phase3-directory-payload.txt'));
if(digest(input)!=='6997cb59b3b56b382cf3444021cc2e47b9efa55749b34f61353bd3e9e0e12d87')throw Error('Directory payload checksum mismatch');
const files=JSON.parse(gunzipSync(Buffer.from(input.toString('ascii'),'base64')));
if(Object.keys(files).length!==6)throw Error('Unexpected directory file count');
const staged=[];
for(const [file,[before,after,b64]] of Object.entries(files)){
 if(!/^(src|tests|scripts)\//.test(file)||file.split('/').some(p=>p==='..'||p==='.')||file.includes('\\'))throw Error('Invalid source path '+file);
 const old=fs.existsSync(file)?fs.readFileSync(file):Buffer.alloc(0);
 if(digest(old)!==before)throw Error('Directory source mismatch '+file);
 const updated=Buffer.from(b64,'base64');if(digest(updated)!==after)throw Error('Directory result mismatch '+file);staged.push([file,updated]);
}
for(const [file,content] of staged){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,content);}
console.log('Verified and applied '+staged.length+' geographic directory and browser gate source files.');
