import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here=path.dirname(fileURLToPath(import.meta.url));
const catalog=JSON.parse(fs.readFileSync(path.join(here,'index.json')));
const [id='list',dest,option,...extra]=process.argv.slice(2);
if(id==='list'){
 console.log(catalog.join('\n'));
}else{
 if((id!=='all'&&!catalog.includes(id))||!dest||(option&&option!=='--prepare')||extra.length)
   throw Error('Usage: node studies/replay.mjs list | (ID | all) NEW_DIRECTORY [--prepare]');
 const toolkit=new URL('../verification/tools/study.mjs',import.meta.url);
 if(!fs.existsSync(toolkit))
   throw Error('Initialize the pinned toolkit with git submodule update --init --recursive');
 const {materialize,replay}=await import(toolkit);
 const ids=id==='all'?catalog:[id];
 const root=path.resolve(dest);
 if(fs.existsSync(root)&&fs.readdirSync(root).length)throw Error('Use an empty destination');
 for(const name of ids){
   const manifest=path.join(here,name+'.json');
   const output=id==='all'?path.join(root,name):root;
   console.log(option?'Preparing':'Running',name,'in',output);
   (option?materialize:replay)(manifest,output);
 }
 if(id==='all'&&!option){
   execFileSync('sh',[path.join(here,'../verification/from-study.sh'),
      path.join(root,'wasm-interface-discovery'),path.join(root,'verification')],{stdio:'inherit'});
 }
 console.log(option?'Prepared':'Verified',ids.length,'studies');
}
