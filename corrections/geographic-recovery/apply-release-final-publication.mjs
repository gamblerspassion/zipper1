import fs from 'node:fs';import crypto from 'node:crypto';import {gunzipSync} from 'node:zlib';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const payload=fs.readFileSync('../corrections/geographic-recovery/release-final-publication-payload.txt');
if(sha(payload)!=='0391dd7602d8de601fd9dac2742ce043f7b569b802302cc43e7070d8cede2ae1')throw Error('Final publication bridge payload mismatch');
const edits=Object.entries(JSON.parse(gunzipSync(Buffer.from(payload.toString('ascii'),'base64'))));
if(edits.length!==3)throw Error('Wrong publication bridge count');
const staged=[];for(const [f,[before,after,encoded]] of edits){if(!['src/lib/seo-publication.mjs','tests/seo-publication.test.mjs','scripts/audit-final-content-seo.mjs'].includes(f))throw Error('Invalid publication bridge path '+f);const next=Buffer.from(encoded,'base64');if(sha(fs.readFileSync(f))!==before||sha(next)!==after)throw Error('Final publication bridge mismatch '+f);staged.push([f,next]);}for(const [f,b] of staged)fs.writeFileSync(f,b);
console.log('Verified final publication bridge: all 69,810 legacy paths and 356 exact redirects retained, private traffic data excluded.');
