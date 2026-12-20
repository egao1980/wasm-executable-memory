import {readFileSync,writeFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const template=readFileSync('demo.template','utf8')
const apps=[...template.matchAll(/option value="([\w-]+)"/g)].map(x=>x[1])
const keys=['shifted','shrink','planar','room',...apps,...apps.map(x=>x+'-trace')]
const binaries=Object.fromEntries(keys.map(k=>[k,readFileSync(k+'.wasm').toString('base64')]))
const html=template.replace('__BIN__',JSON.stringify(binaries))
const map=new Map(Array.from(html.matchAll(/id="([\w-]+)"/g),m=>[m[1],{}]))
const get=id=>{assert.ok(map.has(id),id);return map.get(id)}
const labels=Array.from(html.matchAll(/data-k="(\w+)"/g),m=>({dataset:{k:m[1]}}))
const document={getElementById:get,querySelectorAll:()=>labels,documentElement:{}}
get('mode').value='mix'
vm.runInNewContext(html.split('<script>')[1].split('</script>')[0],{document,atob})
for(let language=0;language<2;language++){
 for(const name of apps){
   get('mode').value=name
   get('mode').onchange()
   const steps={separate:9,staged:12}[name]||3
   assert.equal(get('bar').max,steps)
   for(let i=0;i<steps;i++)get('next').onclick()
   assert.equal(get('cells').innerHTML.includes('cell err'),name==='bad-forward')
   assert.ok(get('next').disabled)
   for(let i=0;i<steps;i++)get('prev').onclick()
   assert.ok(get('prev').disabled)
   assert.ok(labels.every(e=>e.textContent))
 }
 get('lang').onclick()
}
writeFileSync('demo.html',html)
console.log('9 trace variants match clean execution. Both languages passed.')
