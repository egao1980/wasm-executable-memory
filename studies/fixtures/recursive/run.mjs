import fs from 'node:fs'
import assert from 'node:assert/strict'
import {load,buf} from './verify.mjs'
const [id,input,output]=process.argv.slice(2)
if(!['1','2','3'].includes(id)||!input||!output)throw Error('Usage: node run.mjs 3 packed.rgb scores.raw')
const pixels=fs.readFileSync(input)
const n=pixels.length/3
if(!Number.isInteger(n)||n<1||n>2**25)throw Error('Expected 1 to 2^25 packed RGB triples.')
const oracle=load('requests/job'+id)
const [r,w,s]=oracle.effects(n)
const m=new WebAssembly.Memory({initial:Math.ceil((r+w+s)/65536)})
const data=buf(m)
data.set(pixels)
const result=load('apps/job'+id,m).run(0,r,n)
assert.equal(result,1)
for(let j=0;j<n;j++)assert.equal(data[r+j],oracle.pixel(pixels[3*j],pixels[3*j+1],pixels[3*j+2]))
assert.equal(data.subarray(0,r).compare(pixels),0)
fs.writeFileSync(output,data.subarray(r,r+w),{flag:'wx'})
console.log({job:id,pixels:n,scratch:s,outputBytes:w,verified:true})
