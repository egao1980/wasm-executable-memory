// Diagnostic outside primary totals, direct binary interface only.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const mod=n=>new WebAssembly.Module(readFileSync(n+'.wasm'));
for(const x of ['original','fixed','growing']){
 const m=mod('01/'+x),host={env:{abort(){throw Error('abort')}}};
 for(const {module:name} of WebAssembly.Module.imports(m))host[name]??=new WebAssembly.Instance(mod('bank/'+name)).exports;
 const distance=(left,right)=>{
  const a=new WebAssembly.Instance(m,host).exports;
  const put=s=>{const data=Buffer.from(s,'utf16le'),p=a.__retain(a.__alloc(data.length,1));data.copy(Buffer.from(a.memory.buffer,p,data.length));return p};
  return a.levenshtein(put(left),put(right));
 };
 const values=[distance('abc','ab'),distance('ab','abc')];
 console.log(x,values);assert.deepEqual(values,[0,1]);
}
