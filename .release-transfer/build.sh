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
printf '%s  %s\n' '10415f52fedb7028ab565ea0c9677debf3220a88ded51a97f1e7e7a7d70efbde' 'corrections/changes.patch' | sha256sum -c -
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
printf '%s  %s\n' 'cdc27e40c88dbe2372fa40fa7cdd56aa5071163b0b607566bd822e9f495d76c7' '../corrections/approved-cards-v4.json' | sha256sum -c -
node ../corrections/apply-approved-cards-v4.mjs
printf '%s  %s\n' '9e73f3b04e2ce2d22202079e2616e6874a79be8d48d8b1746588dde48fb93f1b' '../corrections/geographic-recovery/restore-release-baseline.mjs' | sha256sum -c -
node ../corrections/geographic-recovery/restore-release-baseline.mjs
printf '%s  %s\n' '4880ba5c4fa81e28c7c79daf72f806412e3e98fcb0b55106c6fd338f7700b334' '../corrections/geographic-recovery/apply-phase2-integrated.mjs' | sha256sum -c -
node ../corrections/geographic-recovery/apply-phase2-integrated.mjs
printf '%s  %s\n' '012138fda61213ebbb11963a7a34815f5a1161009ad407f44c58d52f5963911c' '../corrections/geographic-recovery/apply-phase3-content.mjs' | sha256sum -c -
node ../corrections/geographic-recovery/apply-phase3-content.mjs
printf '%s  %s\n' '1de24e52c56f4f1ae15f2467b82d58b3c85641ecfb4b7445e4c977f76726ff13' '../corrections/geographic-recovery/apply-phase3-expansion.mjs' | sha256sum -c -
node ../corrections/geographic-recovery/apply-phase3-expansion.mjs
printf '%s  %s\n' '851f1ade4216fa2592823b0bff4aa988ba029086554bfece52390a47644a15eb' '../corrections/geographic-recovery/apply-phase3-neighborhood.mjs' | sha256sum -c -
node ../corrections/geographic-recovery/apply-phase3-neighborhood.mjs
printf '%s  %s\n' '227244a15ccb8a8f10af80f932d5d1e8cb256e3dc6d6b79aae3732864982e8d1' '../corrections/geographic-recovery/apply-phase3-directory.mjs' | sha256sum -c -
node ../corrections/geographic-recovery/apply-phase3-directory.mjs
printf '%s  %s\n' '97a8df97381884ea3dab991d7dc8fb2dd87ca91cea95f8135d168f912cfae686' '../corrections/geographic-recovery/apply-final-seo.mjs' | sha256sum -c -
node ../corrections/geographic-recovery/apply-final-seo.mjs
printf '%s  %s\n' '5d2a2236d268a2847fdfb25fa467f1167d789182e06d78e065d72efa75378fc5' '../corrections/geographic-recovery/apply-independent-zip.mjs' | sha256sum -c -
node ../corrections/geographic-recovery/apply-independent-zip.mjs
printf '%s  %s\n' '83868444a67892b7bfeb526d60c22b72cd16f0cba8963f1de9572f190401ebc5' '../corrections/geographic-recovery/apply-geo-closeout.mjs' | sha256sum -c -
node ../corrections/geographic-recovery/apply-geo-closeout.mjs
printf '%s  %s\n' '60884eff1b8aed1b8159f5141123a031f64c54cb0b0a31d6ef8798d8f376c6c7' '../corrections/geographic-recovery/apply-provider-city-4b.mjs' | sha256sum -c -
node ../corrections/geographic-recovery/apply-provider-city-4b.mjs
printf '%s  %s\n' 'c6ce01c1b9f55ada73ba1f22ec64a5454e13a732c23cc776ed2feff5fe9c7190' '../corrections/geographic-recovery/apply-provider-city-branding.mjs' | sha256sum -c -
node ../corrections/geographic-recovery/apply-provider-city-branding.mjs
printf '%s  %s\n' '38fd6dba64cb785835e530a81fe20508ea1e6160c54ac1a090a73db1962ac24c' '../corrections/geographic-recovery/apply-provider-city-content.mjs' | sha256sum -c -
node ../corrections/geographic-recovery/apply-provider-city-content.mjs
printf '%s  %s\n' 'b1c9fc4afb77c5f219d339f1fab41ceb6138ebd3b749e18e6c185a106138559f' '../corrections/geographic-recovery/apply-release-final-publication.mjs' | sha256sum -c -
node ../corrections/geographic-recovery/apply-release-final-publication.mjs
node ../corrections/geographic-recovery/fix-provider-city-astro.mjs
npm ci --no-audit --no-fund
npm run prebuild
printf '%s  %s\n' '125ec45c73e8469f3397bf310c38a96d13179bcf276115eab7cdc9136168a9b9' '../corrections/geographic-recovery/verify-phase4-shopping.mjs' | sha256sum -c -
cp ../corrections/geographic-recovery/verify-phase4-shopping.mjs scripts/verify-phase4-shopping.mjs
node scripts/verify-phase4-shopping.mjs
node --test tests/corrections.test.mjs tests/geographic-recovery-content.test.mjs tests/geographic-recovery-expansion.test.mjs tests/geographic-recovery-neighborhood.test.mjs tests/geographic-recovery-directory.test.mjs tests/geographic-final-target-seo.test.mjs tests/final-pricing-metadata.test.mjs tests/seo-publication.test.mjs tests/geographic-independent-zip-closeout.test.mjs tests/geographic-supplemental-zip-closeout.test.mjs tests/phase5f-address-continuity.test.mjs tests/phase5f-shopping-continuity.test.mjs tests/provider-city-sales.test.mjs tests/starlink-direct-handoff.test.mjs tests/provider-city-branding.test.mjs tests/provider-city-content.test.mjs
npm run build --ignore-scripts
npm run postbuild
