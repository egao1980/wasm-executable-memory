import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
export const sha=path=>createHash('sha256').update(fs.readFileSync(path)).digest('hex')
export const load=(stem,memory,imports={})=>new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(stem+'.wasm')),{env:{memory},...imports}).exports
export const mem=()=>new WebAssembly.Memory({initial:4})
export const buf=m=>Buffer.from(m.buffer)
export const csv=file=>{const [head,...rows]=fs.readFileSync(file,'utf8').trim().split('\n');return rows.map(line=>Object.fromEntries(line.split(',').map((v,i)=>[head.split(',')[i],v])))}
export function bounds(spec,stem,width=1){
 const snap=mem(),oracle=load(spec,snap),memory=mem(),app=load(stem,memory)
 let checks=0
 for (let t=0;t<2;t++){
  if(t)memory.grow(1)
  const a=buf(memory),L=a.length
  for(let i=0;i<L;i++) a[i]=(i*71+(i>>>7)+37)&255
  const cases=[[0,0,0],[L,L,0],[0,L+1,0],[-1,0,1],[5,-1,3],[0,0,0xffffffff],[1,2,0x55555556]]
  for(const n of [1,2,3,5,8,13,127,513,1021,3987]){
    const r=n*3,w=n*width
    cases.push([3,r+3,n],[0,L-w,n],[L-r,0,n],[0,L-w+1,n],[L-r+1,0,n],[w,0,n],[w-1,0,n],[0,r-1,n],[0,0,n])
  }
  for(const args of cases){
   const [s,d,n]=args.map(x=>x>>>0),r=3*n,w=width*n
   const ok=s+r<=L&&d+w<=L&&(d>=s+r||s>=d+w)
   const want=Buffer.from(a)
   if(ok){
    buf(snap).set(a.subarray(s,s+r))
    for(let j=0;j<w;j++) want[d+j]=oracle.byte(n,j)
   }
   assert.equal(app.run(...args),+ok,stem+' '+args)
   assert.equal(a.compare(want),0,stem+' memory '+args)
   checks++
  }
 }
 return checks
}
export function cube(spec,stems,width=1) {
 const n=65536,pages=3+width
 const orig=new WebAssembly.Memory({initial:pages}),src=buf(orig)
 const ref=load(spec,orig)
 assert.deepEqual(ref.effects(n),[3*n,width*n,-1])
 const apps=stems.map(name=>{const m=new WebAssembly.Memory({initial:pages});return {name,a:buf(m),app:load(name,m)}})
 for(let r=0;r<256;r++){
  for(let i=0;i<n;i++){src[i*3]=r;src[i*3+1]=i>>>8;src[i*3+2]=i&255}
  for(let i=0;i<width*n;i++)src[n*3+i]=ref.byte(n,i)
  for(const {a,app,name} of apps){
    a.set(src.subarray(0,n*3));a.fill(167,n*3)
    assert.equal(app.run(0,3*n,n),1,name)
    assert.equal(a.compare(src),0,name+' slab '+r)
  }
 }
}
