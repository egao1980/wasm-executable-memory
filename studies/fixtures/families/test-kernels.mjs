import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=f=>fs.readFileSync(f),mod=f=>new WebAssembly.Module(read(f+'.wasm'))
const prefix=process.argv.includes('--strict')?'strict-':'',models=JSON.parse(read(prefix+'models.json')),records=[]
const a=new WebAssembly.Memory({initial:1}),b=new WebAssembly.Memory({initial:1}),x=new Uint8Array(a.buffer),y=new Uint8Array(b.buffer)
let seed=312367,flag,budget,seen=[]
const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed>>>0}
const data=Uint8Array.from(x,()=>rnd()&255)
const kernels=new WebAssembly.Instance(mod(prefix+'kernels'),{env:{memory:b},test:{hit:n=>{flag.push(n)}}}).exports
const limit={}
const env={memory:a,step(){if(--budget<0)throw limit},address(v){return v}}
function run(fn,args){
 try{return fn(...args)}catch(e){if(e===limit)return limit;if(e instanceof WebAssembly.RuntimeError)return 'trap';throw e}
}
for(const {target,model:m} of models){
 const [module,name]=target.split('.'),root='baseline/pool/'+module
 const types=read(root+'.tsv').toString().split('\n').find(l=>l.startsWith(target+'\t')).split('\t')[2].split(',')
 const orig=new WebAssembly.Instance(mod(root+'-tap'),{env}).exports[name]
 const rec={target,fast:0,fallback:0,traps:0,skipped:0,zero:0,boundary:0}
 for(let j=0;j<1200;j++){
 const pool=[0,1,2,3,4,7,8,9,15,16,17,24,31,32,33,48,63,64,65,93,96,127,128,192,255,256,1024,65504,65527,65535,65536,-1,-8,2147483647,-2147483648]
 const base=rnd()%4096
 const args=types.map((t,i)=>{
 let v=[pool[rnd()%pool.length],rnd()%120,base+rnd()%30,i*256+rnd()%20,rnd()%2?rnd()%96:512+rnd()%1024,rnd()%2?65536-rnd()%64:rnd()%96,0,32*(rnd()%7)][j%8]
 return t==='i64'?BigInt(v):v
 })
 const pass=kernels[target+'-guard'](...args)
 budget=512;flag=[]
 x.set(data);y.set(data)
 const out=run(orig,args)
 if(out===limit){rec.skipped++;continue}
 const got=run(kernels[target],args)
 assert.deepEqual(flag,[pass?-10001:-10002],target)
 assert.deepEqual(got,out,target+' '+args)
 assert(Buffer.from(x.buffer).equals(Buffer.from(y.buffer)),target+' memory '+args)
 if(pass){assert.notEqual(out,'trap');rec.fast++}
 else rec.fallback++
 if(out==='trap')rec.traps++
 if(j%8===6){if(m.counter[0]===0)assert(!pass,target);rec.zero++}
 if(j%8===5)rec.boundary++
 }
 assert(rec.fast&&rec.fallback,target)
 records.push(rec)
}
fs.writeFileSync(prefix+'kernel-tests.json',JSON.stringify(records,null,2))
console.log(records.reduce((a,r)=>{for(const k of ['fast','fallback','traps','skipped'])a[k]=(a[k]||0)+r[k];return a},{}))
