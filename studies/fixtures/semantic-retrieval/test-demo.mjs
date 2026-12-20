import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {tasks} from './challenge/tasks.mjs'
const html=fs.readFileSync('demo.html','utf8')
const nodes=Object.fromEntries([...html.matchAll(/<[^>]* id="(\w+)"[^>]*>/g)].map(m=>[m[1],{style:{},value:m[0].match(/value="(\d+)"/)?.[1]||''}]))
const document={documentElement:{},getElementById:id=>nodes[id]}
vm.runInNewContext(html.split('<script>')[1].split('</script>')[0],{document,atob,WebAssembly})
assert.equal(nodes.out.textContent,'→ 1')
for(let i=0;i<2;i++){
 nodes.lang.onclick()
 nodes.budget.value='7'
 for(const mode of ['full','sample','updated']){
  nodes.mode.value=mode
  for(const arm of ['plain','syntax','base','same','other','all']){
   nodes.arm.value=arm
   for(const task of tasks.filter(t=>t.split==='test')){
     nodes.task.value=task.id
     nodes.task.oninput()
     if(task.id==='t15'&&mode==='sample'){assert.match(nodes.status.textContent,/48/);continue}
     if(['t05','t10'].includes(task.id)){assert.equal(nodes.live.hidden,true);continue}
     for(const [x,y] of [[1,2],[65,97],[255,255],[127,150]]){
       nodes.x.value=x;nodes.y.value=y;nodes.x.oninput()
       assert.equal(nodes.out.textContent,'→ '+task.oracle(x,y))
     }
   }
  }
  assert.match(nodes.results.innerHTML,/5\/10/)
 }
}
console.log('Both languages, all task selections and 1,104 live Wasm outputs passed in a DOM stub.')
