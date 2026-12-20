import {execFileSync} from 'node:child_process';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const items=JSON.parse(readFileSync('mapping.json')),seen=new Set();
for(const id of readdirSync('.').filter(s=>/^\d\d$/.test(s)).sort()){
 const key=items[id];
 assert(!seen.has(key.codeSha256));seen.add(key.codeSha256);
 for(const source of ['original','stripped','masked']){
   const file=id+'/'+source+'.wasm';
   const header=execFileSync('wasm-objdump',['-h',file],{encoding:'utf8'});
   const [,a,b]=header.match(/Code start=(0x\w+) end=(0x\w+)/);
   assert.equal(createHash('sha256').update(readFileSync(file).subarray(+a,+b)).digest('hex'),key.codeSha256,file);
 }
 console.log(id,'identical code');
}
