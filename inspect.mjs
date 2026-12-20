// Run the published image directly, without the compiler or the benchmark.
import fs from 'node:fs'
import assert from 'node:assert/strict'
const m=new WebAssembly.Module(fs.readFileSync(new URL('memory-v2.wasm',import.meta.url)))
const info=JSON.parse(Buffer.from(WebAssembly.Module.customSections(m,'cl.memory.v1')[0]))
const api=new WebAssembly.Instance(m).exports
const name=process.argv[2]||info.optimization.entry
const x=Number(process.argv[3]??168),y=Number(process.argv[4]??37)
const entry=info.entries.find(v=>v.name===name)
assert.ok(entry,'Select a routine or fragment listed in memory-v2.json')
assert.ok([x,y].every(i=>Number.isInteger(i)&&i>=0&&i<256),'Inputs must be bytes')
console.log({generation:info.generation,exports:info.entries.length,name,origin:entry.origin,expression:entry.expression,x,y,result:api[name](x,y)})
if(name===info.optimization.entry){
 assert.equal(api[name](x,y),api.fallback(x,y))
 console.log('Result matches the original implementation.')
}
