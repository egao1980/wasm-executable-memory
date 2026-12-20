import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
const html=fs.readFileSync('semantic.html','utf8')
new vm.Script(html.split('<script>')[1].split('</script>')[0])
const m=fs.readFileSync('duos.wasm')
assert(html.includes(m.toString('base64')))
const mod=new WebAssembly.Module(m)
function run(name,args){
 const memory=new WebAssembly.Memory({initial:3}),buf=new Uint8Array(memory.buffer)
 buf.fill(255);buf.set([1,2,3,4,5,6,7,8],32)
 const e=new WebAssembly.Instance(mod,{env:{memory}}).exports
 try{return {result:e[name](...args),buf}}catch(e){if(!(e instanceof WebAssembly.RuntimeError))throw e;return {result:'trap',buf}}
}
for(let i=0;i<=8;i++){
 const args=[i,128,0,32],x=run('s09.l43',args),y=run('s08.l131',args)
 assert.deepEqual(x,y)
 assert.deepEqual(x.buf.slice(128,128+i),x.buf.slice(32,32+i))
}
for(let i=8;i<=40;i++){
 const args=[196608-i,32n,32],x=run('s02.l116',args),y=run('A.l847',args)
 assert.equal(x.result==='trap',i<32)
 assert.equal(y.result==='trap',i<32)
 assert.equal(x.buf.every((v,k)=>v===y.buf[k]),i>=32)
}
console.log('Script syntax and embedded module checked. All 42 demo inputs passed.')
