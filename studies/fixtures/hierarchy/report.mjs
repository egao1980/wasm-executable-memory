import fs from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
const read=(p,e='utf8')=>fs.readFileSync(p,e)
const top=read('flat/prior/baseline/semantic.html').split('<header>')[0].replace('Semantic loops / Семантика циклов','Executable memory / Исполняемая память')
const binary={}
for(const p of ['','other-'])for(const name of ['request','linked','compact','tests'])binary[p+name]=read('harness/'+p+name+'.wasm','base64')
const data={main:JSON.parse(read('summary.json')).main,binary}
const template=top+read('report.template').replace('__DATA__',()=>JSON.stringify(data))
for(const lang of ['en','ru']){
 const html=template.replace('__RU__',String(lang==='ru'))
 new vm.Script(html.split('<script>')[1].split('</script>')[0])
 fs.writeFileSync(lang==='en'?'system.html':'system-ru.html',html)
}
const modules=Object.fromEntries(Object.entries(binary).map(([name,b])=>[name,new WebAssembly.Module(Buffer.from(b,'base64'))]))
let n=0
for(const p of ['','other-'])for(const style of ['linked','compact']){
 const memory=new WebAssembly.Memory({initial:1}),v=new DataView(memory.buffer)
 const app=new WebAssembly.Instance(modules[p+style],{env:{memory}}).exports
 for(const available of [39,40])for(let i=1;i<=255;i++){
  const address=65536-available,buf=new Uint8Array(memory.buffer)
  buf.fill(0)
  assert.equal(app.run(address,i,42,17,9),+(available===40))
  if(available===40)assert.deepEqual([0,4,8,12,16,36].map(a=>v.getUint32(address+a,true)),[p?1:2,9,17,42,i,p?2:0])
  else assert(buf.every(x=>x===0))
  n++
 }
}
console.log(n,'demo inputs passed')
