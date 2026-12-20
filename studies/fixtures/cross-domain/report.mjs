import {tasks} from './challenge/tasks.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const csv=name=>{const [h,...rows]=readFileSync('checks/'+name+'.csv','utf8').trimEnd().split('\n')
return rows.map(line=>Object.fromEntries(h.split(',').map((k,i)=>[k,line.split(',')[i]])))}
const names=[...new Set(tasks.map(x=>x.domain))]
const test=tasks.filter(t=>t.split==='test')
const traces=csv('counts4')
const rows=csv('round4').map(x=>{
 const mask=+x.mask,task=tasks.find(t=>t.id===x.task)
 const app='apps/m'+String(mask).padStart(2,'0')+'-'+x.task
 const hit=traces.find(t=>t.app===app)
 const uses=hit.trace.split('|').map(x=>x.split('=')).filter(([k])=>k.startsWith('t')).map(([id,c])=>{
   const source=tasks.find(t=>t.id===id)
   assert.ok(source.split==='train'&&(mask&(1<<names.indexOf(source.domain))))
   return {id,domain:source.domain,calls:+c}
 })
 return {id:task.id,domain:task.domain,mask,raw:+x.raw,cost:+x.cost,bytes:+x.bytes,uses,app}
})
const modes=[['base',i=>0],['same',i=>1<<i],['other',i=>31^(1<<i)],['all',i=>31]]
const by=(t,m)=>rows.find(row=>row.id===t.id&&row.mask===m)
const sum=xs=>xs.reduce((a,b)=>a+b,0)
const sets=Object.fromEntries(modes.map(([name,fn])=>[name,test.map(t=>by(t,fn(names.indexOf(t.domain))))]))
const totals=Object.fromEntries(Object.entries(sets).map(([mode,rs])=>[mode,{
 cost:sum(rs.map(t=>t.cost)),bytes:sum(rs.map(t=>t.bytes)),use:rs.filter(t=>t.uses.length).length,
 calls:sum(rs.flatMap(t=>t.uses.map(x=>x.calls))),thresholds:[1,2,3,4,5,6].map(k=>rs.filter(t=>t.cost<=k).length)
}]))
const matrix=names.map((_,i)=>names.map(d=>sum(test.filter(t=>t.domain===d).map(t=>by(t,0).cost-by(t,1<<i).cost))))
const out=['id,domain,task,raw,base,same,other,all,base_bytes,other_bytes,other_training_donors']
for(let j=0;j<test.length;j++){
 const t=test[j],a=sets.base[j],b=sets.other[j]
 out.push([t.id,t.domain,t.title,a.raw,a.cost,sets.same[j].cost,b.cost,sets.all[j].cost,a.bytes,b.bytes,b.uses.map(x=>x.id).join('|')].join(','))
}
writeFileSync('comparison.csv',out.join('\n')+'\n')
writeFileSync('transfer.csv',[['source/target',...names],...matrix.map((r,i)=>[names[i],...r])].map(row=>row.join(',')).join('\n')+'\n')
const report={totals,matrix,sets,names,blind:JSON.parse(readFileSync('checks/blind.json'))}
writeFileSync('results.json',JSON.stringify(report,null,2)+'\n')
console.log(totals,matrix)
console.log(out.join('\n'))
