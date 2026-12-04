import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {gunzipSync} from 'node:zlib';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const bytes=fs.readFileSync('../corrections/geographic-recovery/release-baseline-preimages.txt');
if(sha(bytes)!=='f95ab0585c5f169633da83a2690a4ff224b7b2fb152f11cd79dbd7a919ac2cd3')throw Error('Release baseline preimage payload mismatch');
const inputs=Object.entries(JSON.parse(gunzipSync(Buffer.from(bytes.toString('ascii'),'base64'))));
if(inputs.length!==17)throw Error('Unexpected preimage count');
const staged=[];
for(const [file,[before,after,b64]] of inputs){
 if(!/^tests\/[a-z0-9.-]+\.mjs$/.test(file)&&!['scripts/audit-final-content-seo.mjs','src/lib/seo-publication.mjs'].includes(file))throw Error('Unexpected baseline path '+file);
 const original=fs.existsSync(file)?fs.readFileSync(file):Buffer.alloc(0), restored=Buffer.from(b64,'base64');
 if(sha(original)!==before||sha(restored)!==after)throw Error('Baseline bridge integrity mismatch '+file);
 staged.push([file,restored]);
}
for(const [file,restored] of staged){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,restored);}
console.log('Verified and restored 17 exact overlay preimages (15 tests, 1 audit script, 1 intermediate SEO module); no private traffic data copied.');
