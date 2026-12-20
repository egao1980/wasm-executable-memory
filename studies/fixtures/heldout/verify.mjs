import {readFileSync,writeFileSync} from 'node:fs';
import {brotliCompressSync,brotliDecompressSync,constants} from 'node:zlib';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const read=f=>readFileSync(new URL(f,import.meta.url)), mod=f=>new WebAssembly.Module(read(f+'.wasm'));
const digest=b=>createHash('sha256').update(b).digest('hex');
const manifest=JSON.parse(read('mapping.json')).D;
assert.equal(digest(read('original.wasm')),manifest.sha256);
assert.deepEqual(read('original.wasm').subarray(0xab2,0x5b6a5),read('D.wasm').subarray(0x737,0x5b32a));
for(const line of read('bank.sha256').toString().trim().split('\n')){
 const [sum,file]=line.split('  ');assert.equal(digest(read(file.replace('heldout/',''))),sum);
}
const bank=Object.fromEntries(['expressions','catalog','shared'].map(s=>[s,new WebAssembly.Instance(mod('bank/'+s)).exports]));
function make(name,hit){
 let api,quality,err;
 const text=(p,n)=>Buffer.from(api.memory.buffer,p,n).toString();
 function put(data){const p=api.__wbindgen_malloc(data.length);new Uint8Array(api.memory.buffer,p,data.length).set(data);return p}
 const m=mod(name),wbg={};
 for(const d of WebAssembly.Module.imports(m)) if(d.module==='wbg')wbg[d.name]=()=>{throw Error(d.name)};
 Object.assign(wbg,{
   __wbindgen_object_drop_ref(){},
   __wbindgen_is_undefined(h){return +(h===0)},
   __wbindgen_is_object(h){return +(h===100)},
   __wbindgen_error_new(p,n){err=text(p,n);return 201},
   __wbindgen_string_new(p,n){err=text(p,n);return 202},
   __wbindgen_throw(p,n){throw Error(text(p,n))},
   __wbindgen_json_serialize(ret,h){
    assert.equal(h,100);const data=Buffer.from(JSON.stringify({quality})),p=put(data);
    new Uint32Array(api.memory.buffer,ret,2).set([p,data.length]);
   }
 });
 api=new WebAssembly.Instance(m,{...bank,wbg,test:{hit}}).exports;
 return (op,bytes,q)=>{
  quality=q;const ret=api.__wbindgen_add_to_stack_pointer(-16);
  try{
   const src=put(bytes);
   api[op](ret,src,bytes.length,q===undefined?0:100);
   const [p,n,h,bad]=new Uint32Array(api.memory.buffer,ret,4);
   if(bad)throw Error(op+' '+err+' '+h);
   const out=Buffer.from(new Uint8Array(api.memory.buffer,p,n));
   api.__wbindgen_free(p,n);return out;
  }finally{api.__wbindgen_add_to_stack_pointer(16)}
 };
}
let seed=132;
const rand=()=>seed=(Math.imul(seed,1664525)+1013904223)>>>0;
const msg=Buffer.from('Brotli compression can use a built-in dictionary. Москва · UTF-8. '.repeat(125));
const cases=[Buffer.alloc(0),Buffer.from([0]),Buffer.from('hello world'),Buffer.from('abc'.repeat(97)),msg,Buffer.alloc(8192,255),Buffer.from(Array.from({length:4096},()=>rand()>>>24)),Buffer.from(Array.from({length:65537},(_,i)=>i&255))];
cases.push(Buffer.from(Array.from({length:2048},(_,i)=>JSON.stringify({i,group:i%19,n:rand()%500,enabled:(i%3===0)})).join('\n')),
           Buffer.from('compression software algorithms frequently encoding information management computer applications '.repeat(30)),
           Buffer.from(Array.from({length:49157},(_,i)=>i%54<32?97+i%26:rand()>>>24)),
           Buffer.from(Array.from({length:16384},()=>rand()>>>24)));
const tests=[];
for(const bytes of cases)for(let q=0;q<=11;q++){
 const compressed=brotliCompressSync(bytes,{params:{[constants.BROTLI_PARAM_QUALITY]:q}});
 tests.push({bytes,q,compressed});
}
let phase,logs={};
for(const label of ['original','curated','medium','full','curated-coverage','medium-coverage','coverage']){
 const calls={compress:{},decompress:{}};
 const run=make(label,i=>{const c=calls[phase];c[i]=(c[i]||0)+1});
 let size=0;
 for(const t of tests){
  phase='compress';
  const encoded=run('compress',t.bytes,t.q);
  size+=encoded.length;
  assert.deepEqual(brotliDecompressSync(encoded),t.bytes);
  if(label==='original')t.reference=encoded;
  else assert.deepEqual(encoded,t.reference);
  phase='decompress';
  assert.deepEqual(run('decompress',t.compressed),t.bytes);
  assert.deepEqual(run('decompress',encoded),t.bytes);
 }
 console.log(label,tests.length,'encodes,',tests.length*2,'decodes,',size,'compressed bytes');
 if(label.includes('coverage')){
   const sites=read(label+'.tsv').toString().trim().split('\n').slice(1).map(line=>line.split('\t'));
   const exercised=sites.filter(([i])=>calls.compress[i]||calls.decompress[i]);
   logs[label]={calls,static:sites.length,hit:exercised.length,parents:new Set(exercised.map(s=>s[1])).size,helpers:new Set(exercised.map(s=>s[2])).size,instructions:exercised.reduce((a,s)=>a+Number(s[6]),0),invocations:Object.values(calls).flatMap(Object.values).reduce((a,b)=>a+b,0)};
   const {calls:omit,...summary}=logs[label];console.log(summary);
 }
}
assert.ok(new Set(tests.filter(t=>t.bytes===msg).map(t=>digest(t.reference))).size>1,'quality selection was ineffective');
writeFileSync(new URL('evidence.json',import.meta.url),JSON.stringify(logs,null,2));
