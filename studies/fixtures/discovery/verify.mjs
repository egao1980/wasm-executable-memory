import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const load=(name,memory,extra={})=>new WebAssembly.Instance(new WebAssembly.Module(readFileSync(name+'.wasm')),{env:{memory},...extra}).exports
const memory=()=>new WebAssembly.Memory({initial:7})
const programs=[['planar','convert'],['shrink','compact'],['shifted','mix'],['room','staged'],['planar','reverse'],['planar','separate'],['shifted','unshared'],['shifted','different']]
const bytes=m=>new Uint8Array(m.buffer)
let state=71
const rand=limit=>((state=(Math.imul(1664525,state)+1013904223)>>>0)>>>4)%limit
function exhaustive(name,file){
  const mem=memory(),snap=memory(),app=load(file,mem),request=load(name,snap)
  const a=bytes(mem),o=bytes(snap),n=65536,[r,w,alias,scratch=0]=request.effects(n)
  const dst=alias<0?r:alias
  assert.ok(r===3*n&&w>0&&w<=3*n)
  for(let first=0;first<256;first++){
    for(let i=0;i<n;i++){o[3*i]=first;o[3*i+1]=i>>>8;o[3*i+2]=i&255}
    a.fill(0xa7)
    a.set(o.subarray(0,r))
    assert.equal(app.run(0,dst,n),1)
    for(let j=0;j<w;j++){
      const wanted=request.byte(n,j)
      if(a[dst+j]!==wanted) throw Error(file+' mismatch: '+[first,j,wanted,a[dst+j]])
    }
    if(scratch) assert.deepEqual(a.subarray(r,r+scratch),o.subarray(0,r))
  }
  return n*256
}
function boundaries(name,file){
  const mem=memory(),snap=memory(),app=load(file,mem),req=load(name,snap)
  const [stride,width,alias,extra=0]=req.effects(1)
  const o=bytes(snap)
  let yes=0,no=0
  for(let round=0;round<2;round++){
    if(round) mem.grow(1)
    const a=bytes(mem),L=a.length
    for(let i=0;i<L;i++) a[i]=rand(256)
    const cases=[[0,0,0],[0,3,0],[L,L,0],[L+1,0,0],[-1,2,1],[0,0,0xffffffff],
      [0,3,0x55555556],[9,9,1],[10,13,1],[0,3,2],[0,6,2],[L-3,0,1],[0,L-3,1]]
    for(const n of [1,2,3,4,5,6,7,8,15,16,31,127,128,257,1024,...Array.from({length:35},()=>rand(1536))]){
      const R=n*stride,W=n*width
      const right=alias<0?R:alias
      const last=L-Math.max(R+extra*n,right+W)
      const s=rand(80)
      cases.push([s,s+right,n],[last,last+right,n],[last+1,last+1+right,n],
        [s,s+right-1,n],[s,s+right+1,n],[W+s,s,n],[rand(L),rand(L),n])
    }
    for(const args of cases){
      const [s,d,n]=args.map(x=>x>>>0), read=n*stride,write=n*width
      const valid=s+read+extra*n<=L&&d+write<=L&&(alias<0?(d+write<=s||s+read<=d):d===s+alias)
      const expect=a.slice()
      if(valid){
        yes++
        o.set(a.subarray(s,s+read))
        for(let j=0;j<write;j++) expect[d+j]=req.byte(n,j)
        if(extra)expect.set(o.subarray(0,read),s+read)
      }else no++
      assert.equal(app.run(s,d,n),+valid,file+' '+args)
      assert.deepEqual(a,expect,file+' whole memory '+args)
    }
  }
  return {yes,no}
}
let accepted=0,refused=0
for(const [spec,app] of programs){
  const pixels=exhaustive(spec,app)
  const {yes,no}=boundaries(spec,app)
  accepted+=yes;refused+=no
  console.log(app,{pixels,accepted:yes,refused:no})
}
console.log({accepted,refused})
const m=memory(),snap=memory(),arr=bytes(m)
const req=load('shifted',snap),bad=load('bad-forward',m)
const sample=[255,0,0,0,255,0]
arr.set(sample);bytes(snap).set(sample)
const expected=Array.from({length:6},(_,j)=>req.byte(2,j))
assert.equal(bad.run(0,3,2),1)
const got=[...arr.slice(3,9)]
assert.notDeepEqual(got,expected)
console.log('Unsafe forward traversal detected',{sample,expected,got})
for(const name of ['convert','separate','reverse']){
 const app=load(name,m),spec=load('prior/rgb',m)
 assert.equal(load('prior/test-rgb',m,{app,spec}).check(),-1)
}
console.log('All three disjoint variants also passed the previous exhaustive Wasm verifier.')
