import {readFileSync} from 'node:fs'
const [request, output] = process.argv.slice(2)
if (!request||!output) throw Error('Usage: node check.mjs request-stem output-stem')
function load(name,imports={}) {
  const module=new WebAssembly.Module(readFileSync(name+'.wasm'))
  return new WebAssembly.Instance(module,imports).exports
}
const env={memory:new WebAssembly.Memory({initial:7})}
const spec=load(request),app=load(output,{env})
const result=load('test-'+output,{env,app,spec}).check()
if(result===-2) throw Error('Valid request rejected')
if(result!==-1) throw Error('First mismatch at '+[result>>>16,(result>>>8)&255,result&255])
console.log('All 16,777,216 triples agree with '+request+'.wasm')
