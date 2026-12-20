// Convert the interface discovery run to standalone verifier inputs.
import fs from 'node:fs';
import path from 'node:path';
const dir=process.argv[2];
const read=f=>fs.readFileSync(path.join(dir,f),'utf8').trim();
const bytes=f=>fs.readFileSync(path.join(dir,f+'.wasm')).toString('base64');
const obs=JSON.parse(read('observations.json'));
const flips=new Set(read('scoring/permutations.csv').split('\n').filter(s=>s.endsWith(',1')).map(s=>s.split(',')[0]));
const {extended}=JSON.parse(read('matches.json'));
const code={},bridges={},abi={};
for(const name of extended){
 const [q,d]=name.split('-');
 for(const id of [q,d]){
  const {roots,edges,params}=obs[id];
  code[id]=bytes('opaque/'+id);
  abi[id]={roots,edges,params,reverse:flips.has(id)};
 }
 bridges[name]=bytes('compiled/'+name);
}
fs.writeFileSync('corpus.json',JSON.stringify({abi,code,bridges},null,1)+'\n');
// Only audit.mjs reads the ground truth.
const truth=read('bridges.csv').split('\n').slice(1).map(s=>s.split(',')).filter(row=>row[8]==='1');
fs.writeFileSync('expected.csv','pair,equivalent\n'+truth.map(r=>r[0]+'-'+r[1]+','+r[4]).join('\n')+'\n');
