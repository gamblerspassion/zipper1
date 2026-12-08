import {publicationMode} from '../src/lib/him-publication-mode.mjs';
import {writeProductionPublication} from './him-production-publication.mjs';
import {resolve} from 'node:path';
import {readdirSync,readFileSync,writeFileSync,unlinkSync,existsSync} from 'node:fs';
if(publicationMode()==='production'){writeProductionPublication({root:resolve('dist'),evidence:resolve('evidence/production-publication'),mode:'production'});}else{
for(const n of readdirSync('dist'))if(/^sitemap(?:[-_].*)?\.xml$/.test(n)||n==='sitemap-debug.json'||n==='_redirects')unlinkSync('dist/'+n);
writeFileSync('dist/robots.txt','User-agent: *\nDisallow: /\n');
const p='dist/_headers',prior=existsSync(p)?readFileSync(p,'utf8'):'';
writeFileSync(p,prior+'\n/*\n  X-Robots-Tag: noindex, nofollow\n');
console.log('Preview output protected; independent production publication not enabled.');

}
