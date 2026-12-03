import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {gunzipSync} from 'node:zlib';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const bytes=fs.readFileSync(path.resolve('../corrections/geographic-recovery/independent-zip-payload.txt'));
if(sha(bytes)!=='b62069be5d7b5f128a470bdad3ed205f5137a5d50747ea17119b3c1f494d260e')throw Error('Independent ZIP payload checksum mismatch');
const entries=Object.entries(JSON.parse(gunzipSync(Buffer.from(bytes.toString('ascii'),'base64'))));if(entries.length!==13)throw Error('Independent ZIP file count');const staged=[];
for(const [n,[oldHash,newHash,encoded]] of entries){if(!/^(src|tests)\//.test(n)||n.split('/').some(x=>x==='..'||x==='.')||n.includes('\\'))throw Error('Unsafe path '+n);const old=fs.existsSync(n)?fs.readFileSync(n):Buffer.alloc(0),next=Buffer.from(encoded,'base64');if(sha(old)!==oldHash||sha(next)!==newHash)throw Error('Independent ZIP source mismatch '+n);staged.push([n,next]);}
for(const [n,b] of staged){fs.mkdirSync(path.dirname(n),{recursive:true});fs.writeFileSync(n,b);}console.log('Applied '+staged.length+' verified independent ZIP source files');
