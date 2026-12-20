import fs from 'node:fs'
import {bounds,cube,csv,load,mem,buf,sha} from './verify.mjs'
import assert from 'node:assert/strict'
const grid=csv('checks/grid.csv')
console.log('Coefficient matches among '+grid.length, Object.keys(grid[0]).slice(3).map(k=>grid.reduce((s,x)=>s+Number(x[k]),0)))
const c=[...csv('checks/curve.csv'),...csv('checks/extra.csv')]
const files=[]
for(const task of new Set(c.map(x=>x.task))){
  const stems=c.filter(x=>x.solved==='1'&&x.task===task).map(x=>'apps/'+x.arm+'-'+task)
  if(stems.length) cube('requests/'+task,stems)
  for(const stem of stems){bounds('requests/'+task,stem);files.push(stem+'.wasm')}
}
const a=mem(),o=mem(),spec=load('requests/packed',o),app=load('apps/packed',a)
const n=65536
for(let r=0;r<256;r++){
 const x=buf(o),y=buf(a)
 for(let i=0;i<n;i++){x[3*i]=r;x[3*i+1]=i>>>8;x[3*i+2]=i&255}
 y.set(x);assert.equal(app.run(0,3,n),1)
 for(let j=0;j<n*3;j++)if(spec.byte(n,j)!==y[3+j])throw Error('packed '+[r,j])
 assert.equal(y.subarray(0,3).compare(x.subarray(0,3)),0)
 assert.equal(y.subarray(3+3*n).compare(x.subarray(3+3*n)),0)
}
const before=Buffer.from(buf(a))
for(const args of [[0,0,1],[0,4,1],[0,3,0xffffffff],[262141,262144,1]]) {
 assert.equal(app.run(...args),0);assert.equal(buf(a).compare(before),0)
}
files.push('apps/packed.wasm','apps/packed.plan.sexp','requests/packed.wasm')
fs.writeFileSync('checks/holdout.sha256',files.map(f=>sha(f)+'  '+f+'\n').join(''))
console.log('Held-out curve and packed application verified.')
