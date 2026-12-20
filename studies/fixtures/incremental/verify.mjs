import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const path=n=>new URL(n,import.meta.url),read=n=>readFileSync(path(n)),sha=b=>createHash('sha256').update(b).digest('hex');
const wasm=n=>new WebAssembly.Module(read(n+'.wasm'));
const tsv=n=>read(n+'.tsv').toString().trim().split('\n').slice(1).map(r=>r.split('\t'));
const key=JSON.parse(read('mapping.json')).E,original=read('original.wasm'),masked=read('E.wasm');
assert.equal(sha(original),key.sha256);
assert.equal(sha(masked),key.maskedSha256);
assert.equal(sha(original.subarray(0x18e,0x5c9d)),key.codeSha256);
assert.deepEqual(original.subarray(0x18e,0x5c9d),masked.subarray(0xfd,0x5c0c));
const inputs=read('fixtures.bin'),tests=[];
let pos=0;
function next(){let len=inputs.readUInt32LE(pos);pos+=4;const data=inputs.subarray(pos,pos+len);pos+=len;assert.equal(data.length,len);return data}
while(pos<inputs.length)tests.push({input:next(),native:next()});
assert.equal(tests.length,120);
const plans=tsv('blind'),output={},labels=['base','plus','base3','plus3'];
const stack='./lz4_wasm_bg.js';
function make(label,rows,counts){
 const module=wasm(label);
 const deps=WebAssembly.Module.imports(module).filter(x=>![stack,'test'].includes(x.module));
 const requested=new Set(rows.map(r=>r[3]+'.'+r[4]));
 assert.deepEqual(new Set(deps.map(d=>d.module+'.'+d.name)),requested);
 assert.equal(deps.length,requested.size);
 if(label.startsWith('base'))assert(!deps.some(d=>d.module==='brotli'));
 let phase='host',api;
 const banks=Object.fromEntries([...new Set(deps.map(d=>d.module))].map(name=>[name,new WebAssembly.Instance(wasm('bank/'+name)).exports]));
 api=new WebAssembly.Instance(module,{...banks,
   [stack]:{__wbindgen_string_new(p,n){throw Error(Buffer.from(api.memory.buffer,p,n).toString())}},
   test:{hit(i){assert(i>=1&&i<=counts.length);counts[i-1][phase]++}}
 }).exports;
 return (op,bytes)=>{
   phase='host';
   const ret=api.__wbindgen_add_to_stack_pointer(-16);
   const src=api.__wbindgen_malloc(bytes.length);
   new Uint8Array(api.memory.buffer,src,bytes.length).set(bytes);
   phase=op;
   api[op](ret,src,bytes.length);
   phase='host';
   const [ptr,n,,bad]=new Uint32Array(api.memory.buffer,ret,4);
   if(op==='decompress')assert.equal(bad,0);
   const result=Buffer.from(new Uint8Array(api.memory.buffer,ptr,n));
   api.__wbindgen_free(ptr,n);
   api.__wbindgen_add_to_stack_pointer(16);
   return result;
 };
}
function summary(rows){
 const hit=rows.filter(r=>r.host+r.compress+r.decompress);
 const selected=rs=>new Set(rs.map(r=>r.helper)).size;
 const sum=(rs,k)=>rs.reduce((s,r)=>s+r[k],0);
 return {sites:rows.length,helpers:selected(rows),parents:new Set(rows.map(r=>r.parent)).size,instructions:sum(rows,'ins'),
   reached:hit.length,active:selected(hit),activeParents:new Set(hit.map(r=>r.parent)).size,activeIns:sum(hit,'ins'),
   host:sum(hit,'host'),compress:sum(hit,'compress'),decompress:sum(hit,'decompress')};
}
for(const tag of ['original',...labels]){
 const rows=tag==='original'?[]:tsv(tag);
 const sorted=rs=>rs.map(r=>r.slice(1).join('\t')).sort();
 assert.deepEqual(sorted(rows),sorted(plans.filter(r=>r[0]===tag)));
 const counts=rows.map(([i,p,k,m,f,o,n])=>({site:+i,parent:+p,shape:+k,helper:m+'.'+f,ops:+o,ins:+n,host:0,compress:0,decompress:0}));
 for(const name of tag==='original'?[tag]:[tag,tag+'-hits']){
   if(name!==tag)assert.deepEqual(tsv(name),rows);
   const run=make(name,rows,counts);
   for(const t of tests){
    const value=run('compress',t.input);
    if(tag==='original')t.original=value;
    assert.deepEqual(value,t.original);
    assert.deepEqual(run('decompress',t.original),t.input);
    assert.deepEqual(run('decompress',t.native),t.input);
   }
   console.log(name,'120 encodes and 240 decodes passed');
 }
 if(tag!=='original'){
   const added=counts.filter(r=>r.helper.startsWith('brotli.'));
   output[tag]={bytes:read(tag+'.wasm').length,all:summary(counts),added:summary(added),counts};
   console.log(JSON.stringify(output[tag].all),JSON.stringify(output[tag].added));
 }
}
const frames=tests.flatMap(t=>{const n=Buffer.alloc(4);n.writeUInt32LE(t.original.length);return [n,t.original]});
writeFileSync(path('encoded.bin'),Buffer.concat(frames));
writeFileSync(path('evidence.json'),JSON.stringify(output,null,2)+'\n');
