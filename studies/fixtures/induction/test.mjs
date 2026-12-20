import fs from 'node:fs'
import assert from 'node:assert/strict'
const instances=['reference','induced'].map(name=>{
 const memory=new WebAssembly.Memory({initial:20}),bytes=Buffer.from(memory.buffer)
 const m=new WebAssembly.Module(fs.readFileSync(name+'.wasm'))
 assert.deepEqual(WebAssembly.Module.imports(m),[{module:'env',name:'memory',kind:'memory'}])
 return {bytes,e:new WebAssembly.Instance(m,{env:{memory}}).exports}
})
let seed=314519
function rand(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed>>>0}
const inputs=[0,1,2,3,4,7,8,15,16,32,64,128,256,1024,65504,65528,65532,65535,65536,0x7fffffff,-2147483648,-16,-8,-4,-1]
const size=instances[0].bytes.length
inputs.push(size-8,size-4,size-1,size,size+1)
const images=[Buffer.alloc(size),Buffer.from(Uint8Array.from({length:size},()=>rand()&255)),Buffer.alloc(size,255)]
const records=[]
for(const line of fs.readFileSync('exports.tsv','utf8').trimEnd().split('\n').slice(1)){
 const [id,index,types,returns,writes,guard,loop]=line.split('\t'),fn=instances[1].e[id+'-guard']
 const record={id,success:0,traps:0,admit:0,normalAdmit:0,fallback:0}
 for(let i=0;i<66;i++){
  const values=types.split(',').map((t,j)=>{
   const x=i<inputs.length?inputs[i]:[rand()%128,rand()|0,inputs[rand()%inputs.length],j*4,64+8*j,rand()%2?0:65536-rand()%64,rand()%64+j*256][i%7]
   const probe=i===64?(j===3?8:0):i===65?0:x
   return t==='i64'?BigInt(probe):probe
  })
  // The first KissFFT loop counts up to 32. The second compares its pointer with an end.
  if(loop==='1'){values[0]=i%32;if(values.length===4)values[3]=i*8+48}
  const accepted=fn?fn(...values):1
  record[accepted?'admit':'fallback']++
  const results=instances.map(({bytes,e})=>{
   images[i<64?i%3:0].copy(bytes)
   if(i===65)bytes.writeUInt32LE(1024,0)
   try{return {value:e[id](...values)}}catch(error){if(!(error instanceof WebAssembly.RuntimeError))throw error;return {trap:error.message}}
  })
  assert.deepEqual(results[0],results[1],id+' '+values)
  assert(instances[0].bytes.equals(instances[1].bytes),id+' '+values)
  if(results[0].trap)record.traps++
  else{record.success++;if(accepted)record.normalAdmit++}
 }
 records.push(record)
}
const totals=Object.fromEntries(['success','traps','admit','normalAdmit','fallback'].map(k=>[k,records.reduce((n,x)=>n+x[k],0)]))
console.log(records.length,totals,'no normal fast path:',records.filter(x=>!x.normalAdmit).length)
fs.writeFileSync('differential.json',JSON.stringify({totals,records},null,2))
