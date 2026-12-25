import {readdir,readFile,mkdir,copyFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
const out='public/licenses';await mkdir(out,{recursive:true});const list=[];
for(const entry of await readdir('node_modules',{withFileTypes:true})){
 if(entry.name.startsWith('.'))continue;
 const names=entry.name.startsWith('@')?(await readdir(path.join('node_modules',entry.name))).map(n=>entry.name+'/'+n):[entry.name];
 for(const name of names){const base=path.join('node_modules',name);let pkg;try{pkg=JSON.parse(await readFile(path.join(base,'package.json'),'utf8'));}catch{continue;}
 const notices=(await readdir(base)).filter(n=>/^(licen[cs]e|notice|copying)(\.|$)/i.test(n));
 for(const file of notices)await copyFile(path.join(base,file),path.join(out,name.replaceAll('/','__')+'__'+file));
 list.push({name:pkg.name,version:pkg.version,license:pkg.license??'See upstream',notices});
 }
}
// Canonical Apache text also accompanies the MediaPipe model/WASM, whose npm package omits a standalone file.
await copyFile('node_modules/typescript/LICENSE.txt',path.join(out,'Apache-2.0.txt'));
await writeFile(path.join(out,'dependencies.json'),JSON.stringify(list,null,2));
console.log(`Collected notices for ${list.length} installed packages`);
