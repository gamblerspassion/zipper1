#!/usr/bin/env bash
set -euo pipefail
archive="$(mktemp -t i4a-release-XXXXXX.zip)"
trap 'rm -f "$archive"' EXIT
cat .release-transfer/part-*.bin > "$archive"
printf '%s  %s\n' 'a39a822ee88d011eff5da145876320d111f1032464a22fc9990799f21cae7792' "$archive" | sha256sum -c -
mkdir -p release
unzip -q -o "$archive" -d release
cd release
node --input-type=module - <<'JS'
import fs from 'node:fs';
import crypto from 'node:crypto';
const manifest = JSON.parse(fs.readFileSync('RELEASE_MANIFEST.json','utf8'));
if (Object.keys(manifest).length !== 1222) throw new Error('Wrong manifest count');
for (const [path, hash] of Object.entries(manifest)) {
 if (crypto.createHash('sha256').update(fs.readFileSync(path)).digest('hex') !== hash) throw new Error('Checksum mismatch: '+path);
}
console.log('Verified all 1222 deployment-source files.');
JS
# Apply the verified signup, receiver, favicon and performance changes.
cd ..
printf '%s  %s\n' '1f6c7a053071b462f564a2cd1c363d8d20a9af624b38c952b4efaf856d112527' 'corrections/changes.patch' | sha256sum -c -
printf '%s  %s\n' 'f0debd50802f9b83fbb4cdef14ee2784f87dd37722d87ed6d25062e4f98718e8' 'corrections/favicons.zip' | sha256sum -c -
patch -p1 -d release --batch --forward < corrections/changes.patch
unzip -oq corrections/favicons.zip 'public/*' -d release
cd release
node --input-type=module - <<'JS'
import fs from 'node:fs';
import crypto from 'node:crypto';
const m=JSON.parse(fs.readFileSync('../corrections/manifest.json','utf8'));
for(const [p,h] of Object.entries(m))if(crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')!==h)throw new Error('Correction mismatch '+p);
console.log('Verified correction overlay: '+Object.keys(m).length+' files');
JS
npm ci --no-audit --no-fund
node --test tests/corrections.test.mjs
npm run build
