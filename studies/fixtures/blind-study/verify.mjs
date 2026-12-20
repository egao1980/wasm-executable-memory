import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const read=n=>readFileSync(new URL(n,import.meta.url)),load=n=>new WebAssembly.Instance(new WebAssembly.Module(read(n+'.wasm'))).exports;
const input=JSON.parse(read('mapping.json')),shared=load('shared');
const hash=x=>createHash('sha256').update(x).digest('hex');
for(const line of read('before-reveal.sha256').toString().trim().split('\n')){
 const [h,f]=line.split('  ');assert.equal(hash(read(f)),h);
}
const tsv=n=>read(n+'.tsv').toString().trim().split('\n').slice(1).map(l=>l.split('\t'));
const rows=tsv('catalog'),sites=tsv('sites');
const n=8192;let state=497669;
const rand=()=>state=(Math.imul(state,1664525)+1013904223)>>>0;
const buf=new DataView(new ArrayBuffer(8));
function word(){buf.setUint32(0,rand());buf.setUint32(4,rand());return buf;}
function arg(t,i){
 const x=[0,-1,1,2,3,7,8,10,11,15,16,31,32,33,63,64,127,128,255,256,504,512,65536,2147483647,-2147483648][i];
 if(t==='i32')return x??(rand()|0);
 if(t==='i64')return x!==undefined?BigInt(x):word().getBigInt64(0);
 if(t==='f64')return [0,-0,1,-1,NaN,Infinity,-Infinity][i]??word().getFloat64(0);
 throw Error(t);
}
let total=0,extra=0;const used=new Set();
for (const tag of ['A','B','C']){
 const m=read('inbox/'+tag+'.wasm');
 assert.equal(hash(m),input[tag].maskedSha256);
 const mod=new WebAssembly.Module(m);
 assert.equal(WebAssembly.Module.exports(mod).length,0);
 assert.ok(WebAssembly.Module.imports(mod).every(x=>x.module===''&&x.name===''));
 const probes=load('sites-'+tag);
 let occurrences=0;
 for(const [name,f] of Object.entries(probes)){
  const [label,host,occ]=name.split('_'),id=+label.slice(1);
  const target=({153:155,44:409,505:228})[id]??id;
  const types=rows[id][1].split(',');
  assert.equal(sites.filter(([k,t])=>+k===id && t===tag)[+occ][2],host);
  used.add(target);
  if(id===505)used.add(id);
  for(let i=0;i<n;i++){
   const args=types.map((t,k)=>arg(t,(i+7*k)%n));
   const y=f(...args);
   assert.equal(y,shared['f'+target](...args),name);
   if(id===505)assert.equal(y,shared.f505(...args),name);
  }
  if(target!==id)extra++;
  occurrences++; total++;
 }
 console.log(tag,occurrences,'locations passed.');
}
assert.equal(used.size,27);
assert.equal(Object.keys(shared).length,27);
console.log(total,'locations including',extra,'alternate-form checks.',n*total,'agreements.');
console.log('Boundary control at 512:',shared.f419(512),shared.f420(512));
assert.notEqual(shared.f419(512),shared.f420(512));
