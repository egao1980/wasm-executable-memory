import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {tasks} from './challenge/tasks.mjs'
const read=p=>fs.readFileSync(p,'utf8'),load=p=>JSON.parse(read(p+'.json'))
const {stats,trials}=load('results'),logs=load('checks/transcripts')
for(const [i,t] of trials.entries()){
 t.flow=[]
 for(const [,,k] of logs[i].queries){
  if(t.flow.at(-1)?.[0]===k)t.flow.at(-1)[1]++
  else t.flow.push([k,1])
 }
}
const tests=tasks.filter(t=>t.split==='test')
const labels={initial:'старт',exception:'исключение',guard:'контроль',offset:'смещение',symmetry:'симметрия',edge:'граница',interaction:'пересечение',disagreement:'различение','bit basis':'биты',section:'сечение'}
const binary=fs.readFileSync('memory-v2.wasm').toString('base64')
const data={stats,trials,labels,binary,ids:tests.map(t=>t.id),titles:tests.map(t=>t.title),retrieval:load('search').summary}
const html=read('demo.template').replace('DATA_HERE',()=>JSON.stringify(data))
fs.writeFileSync('demo.html',html)
const nodes=Object.fromEntries([...html.matchAll(/<[^>]* id="(\w+)"[^>]*>/g)].map(m=>[m[1],{value:m[0].match(/value=(\d+)/)?.[1]||''}]))
vm.runInNewContext(html.split('<script>')[1].split('</script>')[0],{document:{getElementById:id=>nodes[id],documentElement:{}},atob,WebAssembly,TextDecoder})
for(let i=0;i<2;i++){
 nodes.language.onclick()
 for(const r of trials){
   nodes.task.value=r.id;nodes.arm.value=r.arm;nodes.seed.value=1+[...new Set(trials.map(x=>x.seed))].indexOf(r.seed);nodes.task.oninput()
   assert.ok(nodes.info.textContent.startsWith(String(r.n)+' '))
 }
 for(const t of tests.filter(t=>load('annotations').some(a=>a.id===t.id))){
   nodes.function.value=t.id
   for(const y of [0,37,255]){
     nodes.y.value=y;nodes.y.oninput()
     assert.equal(nodes.out.textContent,'→ '+t.oracle(168,y))
   }
 }
}
console.log('Passed both languages, 1400 transcript selections and 48 Wasm results with a DOM stub.')
