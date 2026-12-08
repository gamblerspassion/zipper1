/** Parse TypeScript and JavaScript source blocks without generating a site. Not an Astro template/typecheck. */
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const walk=p=>fs.readdirSync(p,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(p,e.name)):[path.join(p,e.name)]);
let blocks=0,errors=[];
for(const file of walk('src').filter(p=>/\.(astro|ts|mjs)$/.test(p))){
  const body=fs.readFileSync(file,'utf8');
  const parts=file.endsWith('.astro')?[...(body.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.slice(1)||[]),...[...body.matchAll(/^[ \t]*<script\b[^\n]*?(?<!\/)>(?:\r?\n)([\s\S]*?)<\/script>/gm)].map(m=>m[1])]:[body];
  for(const [part,source] of parts.entries()){
    if(!source.trim())continue;blocks++;
    const parsed=ts.createSourceFile('block.ts',source,ts.ScriptTarget.ESNext,true,ts.ScriptKind.TS);
    for(const d of parsed.parseDiagnostics)errors.push({file,part,message:ts.flattenDiagnosticMessageText(d.messageText,' ')});
  }
}
console.log(JSON.stringify({blocks,errors},null,2));if(errors.length)process.exitCode=1;
