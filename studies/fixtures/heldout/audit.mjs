import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const read=name=>readFileSync(new URL(name,import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const tsv=name=>read(name+'.tsv').toString().trim().split('\n').slice(1).map(r=>r.split('\t'));
for(const file of ['prediction.sha256','bank.sha256'])for(const line of read(file).toString().trim().split('\n')){
 const [hash,path]=line.split('  ');assert.equal(sha(read(path.replace(/^heldout\//,''))),hash,path);
}
const key=JSON.parse(read('mapping.json')).D;
assert.equal(sha(read('original.wasm')),key.sha256);
assert.equal(sha(read('D.wasm')),key.maskedSha256);
for (const [n,a,b] of [['original',0xab2,0x5b6a5],['D',0x737,0x5b32a]])
 assert.equal(sha(read(n+'.wasm').subarray(a,b)),key.codeSha256);
const phases=JSON.parse(read('evidence.json'));
const shapes=tsv('shapes');
assert.equal(shapes.length,1263);
assert.equal(shapes.filter(s=>s[5]).length,306);
const imports=n=>WebAssembly.Module.imports(new WebAssembly.Module(read(n+'.wasm')));
for(const [plan,run,min] of [['full','coverage',2],['medium','medium-coverage',3],['curated','curated-coverage',2]]){
 const sites=tsv(plan), records=phases[run];
 assert.deepEqual(tsv(run),sites);
 const wanted=new Set(),active=new Set(),parents=new Set();
 let n=0,hot=0,calls=0;
 for(const [j,[site,parent,k,src,f,ops,size]] of sites.entries()){
   assert.equal(+site,j+1);
   assert.equal(shapes[k][5],src+'.'+f);
   assert.equal(shapes[k][3],ops);
   assert(+ops>=min);
   if(plan==='curated')assert.equal(src,'shared');
   wanted.add(src+'.'+f);
   const count=(records.calls.compress[site]||0)+(records.calls.decompress[site]||0);
   if(count){active.add(src+'.'+f);parents.add(parent);n++;hot+=Number(size);calls+=count}
 }
 for(const f of [plan,run]){
   const linked=imports(f).filter(i=>i.module!=='wbg'&&i.module!=='test').map(i=>i.module+'.'+i.name);
   assert.equal(linked.length,wanted.size);
   assert.deepEqual(new Set(linked),wanted);
 }
 assert.deepEqual([sites.length,n,hot,calls,active.size,parents.size],[records.static,records.hit,records.instructions,records.invocations,records.helpers,records.parents]);
 console.log(plan,sites.length,'sites,',wanted.size,'imports,',active.size,'exercised helpers,',calls,'calls');
}
console.log('All integrity and coverage checks passed.');
