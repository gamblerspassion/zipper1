import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {providerCatalog} from '../src/lib/additional-provider-model.mjs';
import {projectCardInputs} from '../src/lib/research-card-inputs.mjs';
export function writeResearchCardInputs(directory){
 const source=new URL('../public/data/fin-research/',import.meta.url);
 const catalog=providerCatalog(JSON.parse(readFileSync(join(directory,'provider-references.json'),'utf8')));
 const files=readdirSync(source).filter(f=>/^zip-\d{3}\.json$/.test(f)).sort();
 if(!files.length)throw Error('Missing detailed ZIP research');
 let records=0;
 for(const file of files){
  const data=JSON.parse(readFileSync(new URL(file,source),'utf8'));
  const projected=Object.fromEntries(Object.entries(data).map(([zip,record])=>{records++;return [zip,projectCardInputs(record,catalog)];}));
  writeFileSync(join(directory,'research-cards-'+file.slice(4)),JSON.stringify(projected));
 }
 return {shards:files.length,records};
}
