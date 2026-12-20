import fs from 'node:fs'
import assert from 'node:assert/strict'
import {tasks} from './challenge/tasks.mjs'
const read=f=>fs.readFileSync(f,'utf8'),load=f=>JSON.parse(read(f+'.json')),csv=f=>read('checks/'+f+'.csv').trim().split('\n').slice(1).map(r=>r.split(','))
const entries=load('checks/entries'),rejections=load('checks/rejected')
const accepted=read('checks/verifiedprobe.txt').trim().split('\n')
const counts=csv('countsprobe'),built=csv('roundprobe'),keys=load('checks/key')
const {queries}=load('blind/matched')
for(const {id} of Object.values(keys)){
 const oracle=tasks.find(t=>t.id===id).oracle
 const table=fs.readFileSync('frozen/checks/'+id+'.bin')
 for(let p=0;p<65536;p++)assert.equal(table.readInt32LE(p*4),oracle(p>>>8,p&255))
}
const bank=read('bank/blind.csv').trim().split('\n').slice(1)
const totals=[]
for(const r of entries){
 const {id,q,k,expr,mode,arm}=r
 r.title=tasks.find(t=>t.id===id).title
 r.pass=false
 if(!expr)continue
 const path='apps/p'+k+'-'+id
 const line=built.find(a=>a[1]===id&&+a[0]===k)
 assert.equal(+line[3],r.cost)
 r.bytes=+line[4]
 if(!accepted.includes(path)){
   const miss=rejections.find(a=>a.path===path)
   assert.ok(miss)
   r.errors=miss.bad;r.first=miss.first
   continue
 }
 r.pass=true
 const [,n,tags]=counts.find(a=>a[0]===path)
 r.calls=+n;r.trace=tags
 const refs=[...expr.matchAll(/"d(\d+)"/g)].map(m=>bank[+m[1]].split(','))
 for(const [,label,,mask] of refs){
   assert.ok(tags.includes(label+'='))
   if(arm==='other')assert.equal(+mask&(1<<r.d),0)
   if(arm==='same')assert.ok(!+mask||+mask===(1<<r.d))
   if(['plain','base'].includes(arm))assert.equal(+mask,0)
 }
 if(arm==='plain')assert.equal(refs.length,0)
 r.transfer=refs.some(a=>+a[3]&&+a[3]!==1<<r.d)
}
for(const mode of ['original','sample','updated','full']){
 for(const arm of ['plain','syntax','base','same','other','all']){
   const group=entries.filter(r=>r.mode===mode&&r.arm===arm)
   if(!group.length)continue
   const ok=group.filter(r=>r.pass)
   const sum=f=>ok.reduce((s,r)=>s+r[f],0)
   totals.push({mode,arm,pass:ok.length,rejected:group.filter(r=>r.errors).length,ops:sum('cost'),bytes:sum('bytes'),reuse:ok.filter(r=>r.calls).length,cross:ok.filter(r=>r.transfer).length,calls:sum('calls'),caps:[3,4,5,7,10,11,12,18].map(k=>ok.filter(r=>r.cost<=k).length).join(' ')})
 }
}
const probes=queries.q0.map(({name},i)=>{
 const rows=Object.entries(queries).map(([q,a])=>({id:keys[q].id,...a[i]}))
 assert.ok(rows.every(r=>new Set(r.ps).size===72))
 return {name,passed:rows.reduce((s,r)=>s+r.passed,0),top1:rows.filter(r=>r.rank===1).length,rank:rows.filter(r=>r.rank).sort((a,b)=>a.id.localeCompare(b.id)).map(r=>r.id+'='+r.rank).join(' ')}
})
console.table(totals);console.table(probes)
const out={totals,probes,entries}
fs.writeFileSync('results.json',JSON.stringify(out,null,2)+'\n')
for(const [name,data] of Object.entries({totals,probes,entries})){
 const cols=Object.keys(Object.assign({},...data))
 fs.writeFileSync(name+'.csv',[cols.join(','),...data.map(r=>cols.map(k=>'"'+String(r[k]??'').replaceAll('"','""')+'"').join(','))].join('\n')+'\n')
}
const modules=Object.fromEntries(entries.filter(r=>r.pass).map(r=>[r.k+'-'+r.id,fs.readFileSync('apps/p'+r.k+'-'+r.id+'.wasm').toString('base64')]))
if(fs.existsSync('demo.template'))fs.writeFileSync('demo.html',read('demo.template').replace('DATA_HERE',()=>JSON.stringify({...out,modules})))
