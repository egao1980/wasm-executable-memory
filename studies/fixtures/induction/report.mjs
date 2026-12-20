import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const read=(f,t='utf8')=>fs.readFileSync(f,t)
const top=read('prior/baseline/semantic.html').split('<header>')[0].replace('Semantic loops / Семантика циклов','Induction / Вывод семейств')
const data={...JSON.parse(read('summary.json')),wasm:read('induced.wasm','base64')}
const template=top+read('report.template').replace('__DATA__',()=>JSON.stringify(data))
for(const lang of ['en','ru']){
 const code=template.replace('__RU__',String(lang==='ru'))
 new vm.Script(code.split('<script>')[1].split('</script>')[0])
 fs.writeFileSync(lang==='ru'?'induction-ru.html':'induction.html',code)
}
const memory=new WebAssembly.Memory({initial:1}),view=new DataView(memory.buffer)
const e=new WebAssembly.Instance(new WebAssembly.Module(Buffer.from(data.wasm,'base64')),{env:{memory}}).exports
for(let i=-8;i<=16;i+=4){
 const args=[128,128+i,3,0],id='s12.u51.119'
 view.setInt32(136,10,true);view.setInt32(132+i,21,true)
 assert.equal(e[id+'-guard'](...args),+(i===4))
 assert.equal(e[id](...args),24);assert.equal(view.getInt32(136,true),24)
}
console.log('Both scripts parsed, all seven demo inputs verified.')
