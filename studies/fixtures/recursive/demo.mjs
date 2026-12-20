import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {csv} from './verify.mjs'
const read=p=>fs.readFileSync(p,'utf8')
const rows=[1,2,3,4].flatMap(r=>csv('checks/round'+r+'.csv'))
const labels=['cold','seeded','bootstrap','recursive','deep']
const summary=labels.map(arm=>{
 const scores=[1,2,3,4].map(r=>rows.filter(x=>x.arm===arm&&Number(x.round)===r&&x.solved==='1').length)
 return [arm,...scores,scores.reduce((a,b)=>a+b)]
})
fs.writeFileSync('comparison.csv',['arm,batch1,batch2,batch3,holdout,total',...summary.map(x=>x.join(','))].join('\n')+'\n')
const tests=[...rows,...csv('checks/curve.csv'),...csv('checks/extra.csv')].filter(x=>x.task.startsWith('r4-'))
const modes=['cold','at1','at2','at3','at4','deep','extra']
const hits=Object.fromEntries(modes.map(m=>[m,tests.filter(x=>x.arm===m).map(x=>Number(x.solved))]))
const links={},parts=new Set()
for(let i=1;i<=3;i++){
 const [name,l,r]=read('apps/job'+i+'.tsv').trim().split('\t')
 links[name]=[l,r]
 for(const k of [name,l,r,name+'-calls','requests/job'+i])parts.add(k)
}
const bins=Object.fromEntries([...parts].map(k=>[k,fs.readFileSync(k+'.wasm').toString('base64')]))
const paths=csv('checks/paths.csv')
const html=read('demo.template').replace('__DATA__',JSON.stringify({hits,links,bins,paths}))
const elements=new Map([...html.matchAll(/id="(\w+)"/g)].map(m=>[m[1],{style:{}}]))
const localized=[...html.matchAll(/data-k="(\w+)"/g)].map(m=>({dataset:{k:m[1]}}))
const get=id=>{assert.ok(elements.has(id));return elements.get(id)}
const document={documentElement:{},getElementById:get,querySelectorAll:()=>localized}
get('mode').value='at4';get('job').value=3
for(const k of ['r','g','b'])get(k).value=0
vm.runInNewContext(html.split('<script>')[1].split('</script>')[0],{document,atob})
for(let lang=0;lang<2;lang++){
 for(const mode of modes){
   get('mode').value=mode;get('mode').oninput()
   assert.equal(hits[mode].length,12)
   assert.ok(localized.every(x=>x.textContent))
 }
 for(let j=1;j<=3;j++)for(let i=0;i<256;i++){
   get('job').value=j;get('r').value=i;get('g').value=i*35%256;get('b').value=255-i
   get('r').oninput()
   assert.equal(get('flow').innerHTML.split('class="piece"').length,j+2)
 }
 get('lang').onclick()
}
fs.writeFileSync('demo.html',html)
console.log(read('comparison.csv'),'1,536 interactive Wasm tests passed')
