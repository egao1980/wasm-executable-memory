import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=s=>JSON.parse(fs.readFileSync(s+'.json')),sum=(xs,f)=>xs.reduce((n,r)=>n+f(r),0)
const csv=(file,rows)=>fs.writeFileSync(file,Object.keys(rows[0]).join(',')+'\n'+rows.map(r=>Object.values(r).join(',')).join('\n')+'\n')
const trace=(id,arm,extra)=>read('linked/'+id+'/'+arm+(extra?'-extra':'')+'-trace')
const reached=x=>!x.work?0:x.kind==='expr'?x.ins:x.visits.filter(Boolean).length
function audit(extra){
 const runs=read(extra?'extra':'rerun'),sites=[],rows=[]
 for(const {id,name,ins,tests,arms} of runs){
 const {semantic:a,family:b,strict:c}=arms
 const old=trace(id,'semantic',extra),main=trace(id,'family',extra),control=trace(id,'strict',extra)
 const overlap=(x,y)=>x.parent===y.parent&&x.start<y.end&&x.end>y.start
 for(const x of old){
  const match=main.filter(y=>overlap(x,y));assert.equal(match.length,1)
  const y=match[0]
  assert(y.start<=x.start&&y.end>=x.end)
  if(!y.name.includes('@'))assert.deepEqual([y.name,y.work,y.visits],[x.name,x.work,x.visits])
 }
 for(const x of main.filter(x=>x.name.includes('@'))){
  const [provider,target,kind]=x.name.split('@'),covered=old.filter(y=>overlap(x,y)),z=control[x.site-1]
  assert.equal(z.start,x.start);assert.equal(z.parent,x.parent);assert.equal(z.end,x.end)
  assert.equal(x.work+x.miss,z.work+z.miss)
  const s={id,name,site:x.site,parent:x.parent,start:x.start,end:x.end,provider,target,kind,ins:x.ins,netIns:x.ins-sum(covered,y=>y.ins),workIns:reached(x),netWork:reached(x)-sum(covered,reached),calls:x.work,fallback:x.miss,strictCalls:z.work,strictFallback:z.miss,setup:x.setup,iterations:x.ops.reduce((n,op,i)=>n+(op==='loop'?x.visits[i+1]:0),0)}
  sites.push(s)
 }
 const group=sites.filter(x=>x.id===id)
 assert.equal(sum(group,s=>s.netIns),b.ins-a.ins)
 assert.equal(sum(group,s=>s.netWork),b.workIns-a.workIns)
 rows.push({id,name,ins,tests,baseline:a.ins,family:b.ins,netIns:b.ins-a.ins,before:a.workIns,strict:c.workIns,after:b.workIns,netWork:b.workIns-a.workIns,loopsBefore:a.loopSites,loopsAfter:b.loopSites,sites:group.length,used:group.filter(s=>s.calls).length,calls:b.adapters.calls,miss:b.miss,bytes:b.bytes-a.bytes})
 }
 const totals={}
 for(const tag of ['frozen','prior','semantic','strict','family']){
 const a=k=>sum(runs,r=>r.arms[tag][k])
 totals[tag]=Object.fromEntries(['ins','workIns','sites','workSites','procs','reached','withLoop','loopSites','loopStoreSites','iterations','bytes','miss'].map(k=>[k,a(k)]))
 }
 const kinds={}
 for(const kind of ['copy','fill','literal','all']){
 const s=sites.filter(x=>kind==='all'||x.kind===kind)
 kinds[kind]={sites:s.length,used:s.filter(x=>x.calls).length,...Object.fromEntries(['ins','netIns','workIns','netWork','calls','fallback','strictCalls','strictFallback','iterations'].map(k=>[k,sum(s,x=>x[k])]))}
 }
 const prefix=extra?'extra-':''
 csv(prefix+'comparison.csv',rows);csv(prefix+'sites.csv',sites)
 return {instructions:sum(rows,r=>r.ins),tests:sum(rows,r=>r.tests),totals,kinds,rows}
}
const main=audit(false),extra=audit(true)
fs.writeFileSync('summary.json',JSON.stringify({main,extra},null,2))
console.log(main.totals,main.kinds,extra.kinds.all)
