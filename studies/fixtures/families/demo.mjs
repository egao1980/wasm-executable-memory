import assert from 'node:assert/strict'
import fs from 'node:fs'
const module=new WebAssembly.Module(fs.readFileSync('families.wasm'))
assert.deepEqual(WebAssembly.Module.imports(module),[{module:'env',name:'memory',kind:'memory'}])
const memory=new WebAssembly.Memory({initial:1}),mem=new Uint8Array(memory.buffer)
const e=new WebAssembly.Instance(module,{env:{memory}}).exports
const strict=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync('strict-kernels.wasm')),{env:{memory},test:{hit(){}}}).exports
let n=0
for(let distance=-32;distance<=32;distance++){
 const args=[128+distance,128,0,32]
 assert.equal(e['s07.l28-guard'](...args),1)
 assert.equal(strict['s07.l28-guard'](...args),+(Math.abs(distance)>=32))
 for(let i=0;i<mem.length;i++)mem[i]=i&255
 const reference=mem.slice()
 for(let off=0;off<32;off+=8)reference.set(reference.slice(128+off,136+off),128+distance+off)
 assert.deepEqual(e['s07.l28'](...args),[160+distance,160,32])
 assert.deepEqual(mem,reference)
 n++
}
for(let size=0;size<=96;size++){
 const args=[size,128];mem.fill(255)
 assert.equal(e['s04.l30-guard'](...args),+(size>=32))
 assert.deepEqual(e['s04.l30'](...args),[size%32,128+size-size%32])
 assert(mem.every((v,i)=>v===(i>=128&&i<128+size-size%32?0:255)))
 n++
}
mem.fill(255)
assert.equal(e['s02.l116-guard'](65511,32n,32),0)
assert.throws(()=>e['s02.l116'](65511,32n,32),WebAssembly.RuntimeError)
assert.deepEqual([...mem.slice(65511,65519)],[32,0,0,0,0,0,0,0])
assert(mem.slice(65519).every(x=>x===255))
console.log(n+1,'standalone cases passed, including the partial write before a trap')
