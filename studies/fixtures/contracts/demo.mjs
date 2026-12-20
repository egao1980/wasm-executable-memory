import {readFileSync,writeFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const keys=['convert','alternate','wrong-order','test-rgb','rgb']
const binaries=Object.fromEntries(keys.map(k=>[k,readFileSync(k+'.wasm').toString('base64')]))
const html=readFileSync('demo.template','utf8').replace('__BINARY_DATA__',JSON.stringify(binaries))
const map=new Map(Array.from(html.matchAll(/id="([\w-]+)"/g),m=>[m[1],{style:{}}]))
const get=id=>{assert.ok(map.has(id),id);return map.get(id)}
const labels=Array.from(html.matchAll(/data-k="(\w+)"/g),m=>({dataset:{k:m[1]}}))
const document={getElementById:get,querySelectorAll:()=>labels,documentElement:{}}
get('variant').value='convert'
for(const k of ['r','g','b']) get(k).value='42'
vm.runInNewContext(html.split('<script>')[1].split('</script>')[0],{document,atob,setTimeout:fn=>fn()})
for(let language=0;language<2;language++){
 for(const name of keys.slice(0,3)){
   get('variant').value=name
   get('variant').onchange()
   get('example').onclick()
   assert.equal(get('result').className==='bad',name==='wrong-order')
   get('check').onclick()
   assert.match(get('verdict').textContent,name==='wrong-order'?/0, 1, 2/:/16.777.216/)
   for(let i=0;i<256;i++){
     get('g').value=i
     get('g').oninput()
     if(name!=='wrong-order') assert.equal(get('result').className,'')
   }
   assert.ok(labels.every(e=>e.textContent))
 }
 get('lang').onclick()
}
writeFileSync('demo.html',html)
console.log('Three builds, both languages, six exhaustive checks and 1,536 slider changes passed in Node.')
