import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
const read=name=>fs.readFileSync(new URL(name+'.wasm',import.meta.url))
const instantiate=(name,imports={})=>new WebAssembly.Instance(new WebAssembly.Module(read(name)),imports).exports
const digest=name=>createHash('sha256').update(read(name)).digest('hex')
const runs=[]
for(const prefix of ['','other-']){
 const request=prefix+'request',spec=instantiate(request).record_v1()
 assert.equal(spec.length,18)
 const span=Math.max(...spec.filter((_,i)=>i%3===0))+4
 const bounds=[0,1,2,3,4,31,64,4095,65535,65536,65536-span-1,65536-span,65536-span+1,0x7fffffff,-span,-1]
 const cases=Array.from({length:256},(_,i)=>[bounds[i%bounds.length],i,-i,Math.imul(i,123456789),i%2?-2147483648:2147483647])
 for(const style of ['linked','compact']){
  const target=prefix+style
  assert(read(target).equals(read(target+'-repeat')))
  const memory=new WebAssembly.Memory({initial:1}),env={memory},app=instantiate(target,{env}),actual=Buffer.from(memory.buffer)
  assert.equal(instantiate(prefix+'tests',{env,app}).check(),1)
  assert.equal(instantiate((prefix?'':'other-')+'tests',{env,app}).check(),0)
  const expected=Buffer.alloc(actual.length)
  for(const args of cases){
   actual.fill(0x5a);expected.fill(0x5a)
   const addr=args[0]>>>0,ok=addr+span<=actual.length
   if(ok)for(let i=0;i<spec.length;i+=3){
    const [off,src,literal]=spec.slice(i,i+3)
    expected.writeInt32LE(src?args[src]:literal,addr+off)
   }
   assert.equal(app.run(...args),+ok)
   assert.equal(actual.equals(expected),true)
  }
  runs.push({request,requestDigest:digest(request),target,targetDigest:digest(target),size:read(target).length,repeatIdentical:true,tests:cases.length,wasmPositive:1,wasmNegative:0})
 }
}
fs.writeFileSync(new URL('results.json',import.meta.url),JSON.stringify(runs,null,2)+'\n')
console.log('4 builds, 1024 input comparisons, 4 positive and 4 negative Wasm checks passed.')
