import {readFileSync as read,writeFileSync as write} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {tasks} from './challenge/tasks.mjs'
const data=JSON.parse(read('results.json')),rows=read('checks/round4.csv','utf8').trimEnd().split('\n').slice(1)
data.bins={};data.links={}
for(const entry of [...data.sets.base,...data.sets.other]){
 for(const k of [entry.app,entry.app+'-trace'])data.bins[k]=read(k+'.wasm').toString('base64')
 const tag=rows.find(l=>l.startsWith(entry.mask+','+entry.id+',')).split(',')[5]
 data.links[entry.app]=tag?tag.split('|'):[]
}
const html=read('demo.template','utf8').replace('__DATA__',JSON.stringify(data))
const els=new Map([...html.matchAll(/id="(\w+)"/g)].map(m=>[m[1],{}]))
for(let i=0;i<10;i++)els.set('tile'+i,{setAttribute(k,v){this[k]=v}})
const loc=[...html.matchAll(/data-t="(\w+)"/g)].map(m=>({dataset:{t:m[1]}}))
const get=id=>{assert.ok(els.has(id),id);return els.get(id)}
const document={documentElement:{},getElementById:get,querySelectorAll:()=>loc}
get('x').value=60;get('y').value=134;get('budget').value=3
vm.runInNewContext(html.split('<script>')[1].split('</script>')[0],{document,atob})
for(let j=0;j<2;j++){
 for(let i=0;i<10;i++){
  const entry=data.sets.other[i]
  get('tile'+i).onclick()
  const task=tasks.find(t=>t.id===entry.id)
  for(let k=0;k<256;k++){
   const y=(k*39+5)%256
   get('x').value=k;get('y').value=y;get('x').oninput()
   assert.ok(get('result').textContent.endsWith('= '+task.oracle(k,y)))
   assert.ok(!get('source').textContent.includes('undefined'))
  }
 }
 for(let b=1;b<=6;b++){get('budget').value=b;get('budget').oninput();assert.equal(get('cap').textContent,b)}
 assert.ok(loc.every(x=>x.textContent))
 get('lang').onclick()
}
write('demo.html',html)
console.log('5,120 live examples matched the oracle. All budget and language controls passed in Node.')
