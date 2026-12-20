import {tasks} from './challenge/tasks.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const domains=[...new Set(tasks.map(x=>x.domain))]
assert.equal(domains.length,5)
const op=new Set('add sub mul min max and or xor shl shr sar lt gt eq abs if x y'.split(' '))
function syntax(x){
 if(Array.isArray(x))return '('+x.map(syntax).join(' ')+')'
 if(Number.isInteger(x))return String(x)
 assert.ok(op.has(x));return ':'+x
}
const counts=domains.map(()=>0), lines=[],observations=[]
for(const t of tasks){
 const i=domains.indexOf(t.domain)
 assert.match(t.id,/^t\d+$/)
 const round=t.split==='train'?++counts[i]:4
 lines.push('("'+t.id+'" '+i+' '+round+' '+syntax(t.expr)+')')
 if(round===4){
   const arr=new Int32Array(65536)
   for(let a=0;a<arr.length;a++)arr[a]=t.oracle(a>>>8,a&255)
   fs.writeFileSync('checks/'+t.id+'.bin',new Uint8Array(arr.buffer))
   observations.push(t.id+' '+i)
 }
}
assert.deepEqual(counts,[3,3,3,3,3])
fs.writeFileSync('checks/inputs.sexp',lines.join('\n')+'\n')
fs.writeFileSync('checks/observations.txt',observations.join('\n')+'\n')
