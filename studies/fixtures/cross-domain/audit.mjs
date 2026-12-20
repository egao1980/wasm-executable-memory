import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const load=name=>new WebAssembly.Instance(new WebAssembly.Module(read(name+'.wasm'))).exports
const library=load('bank/all'),plain=load('bank/direct')
const training=read('bank/all.tsv','utf8').trim().split('\n').slice(1).map(l=>l.split('\t'))
const deps=new Map(training.map(([id,source])=>[id,source]))
let nested=0,across=0,pairs=0,state=93
const next=()=>state=(Math.imul(state,1664525)+1013904223)|0
for(const [id,source,,pattern,body] of training){
  const q=[...body.matchAll(/:INVOKE "(k[0-9]+)"/g)].map(m=>m[1])
  if(q.length) nested++
  if(q.some(z=>deps.get(z).startsWith('t')))across++
  for(const z of q)assert.ok(+z.slice(1)<+id.slice(1))
  for(let i=0;i<128;i++){
    const a=Array.from({length:4},(_,j)=>i<8?[0,1,-1,127,255,256,-2147483648,2147483647][(i+j)%8]:next())
    assert.equal(library[id](...a),plain[id](...a),id)
    pairs++
  }
}
const live=name=>new WebAssembly.Instance(new WebAssembly.Module(read(name+'.wasm')),{env:{memory:new WebAssembly.Memory({initial:1})}}).exports
const grid=live('apps/m23-t19'),score=live('apps/m15-t25')
assert.equal(grid.apply(120,96),0)
assert.notEqual(grid.apply(96,120),0)
assert.notEqual(score.apply(120,96),grid.apply(0,0))
console.log({templates:training.length,nested,earlierTrainingDependency:across,pairs})
