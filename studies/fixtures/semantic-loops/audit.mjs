import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=f=>JSON.parse(fs.readFileSync(f+'.json')),runs=read('rerun'),extra=read('extra'),summary=[],sites=[],sum=(list,f)=>list.reduce((a,r)=>a+f(r),0)
const csv=(file,rows)=>fs.writeFileSync(file,Object.keys(rows[0]).join(',')+'\n'+rows.map(r=>Object.values(r).join(',')).join('\n')+'\n')
const workIns=r=>!r.work?0:r.kind==='expr'?r.ins:r.visits.filter(Boolean).length
const sumArms=(list,arm)=>Object.fromEntries(['ins','workIns','sites','workSites','procs','reached','withLoop','loopSites','loopStoreSites','calls','iterations'].map(k=>[k,sum(list,r=>r.arms[arm][k])]))
const by={}
for(const tag of ['seed','frozen','learned','semantic'])by[tag]=sumArms(runs,tag)
for(const {id,name,ins,tests,arms} of runs){
 const {learned:a,semantic:b}=arms,s=b.semantic
 const structural=read(id+'/learned-trace'),selected=read(id+'/semantic-trace')
 const check=(x,y)=>x.parent===y.parent&&x.end>y.start&&y.end>x.start
 for(const x of structural){
 const covering=selected.filter(y=>check(x,y))
 assert.equal(covering.length,1)
 const y=covering[0]
 assert(x.start>=y.start&&x.end<=y.end)
 if(!y.name.includes(':'))assert.deepEqual([x.name,x.work,x.visits],[y.name,y.work,y.visits])
 }
 for(const y of selected.filter(y=>y.name.includes(':'))){
 const old=structural.filter(x=>check(x,y))
 const [provider,target]=y.name.split(':')
 sites.push({id,name,site:y.site,parent:y.parent,start:y.start,end:y.end,provider,target,ins:y.ins,netIns:y.ins-sum(old,x=>x.ins),workIns:workIns(y),netWorkIns:workIns(y)-sum(old,workIns),calls:y.work,setup:y.setup,iterations:y.ops.reduce((a,op,i)=>a+(op==='loop'?y.visits[i+1]:0),0)})
 }
 assert.equal(sum(sites.filter(x=>x.id===id),x=>x.netWorkIns),b.workIns-a.workIns)
 assert.equal(sum(sites.filter(x=>x.id===id),x=>x.netIns),b.ins-a.ins)
 summary.push({id,name,ins,tests,structural:a.ins,semantic:b.ins,netIns:b.ins-a.ins,reachedBefore:a.workIns,reachedAfter:b.workIns,netWorkIns:b.workIns-a.workIns,loopsBefore:a.loopSites,loopsAfter:b.loopSites,linked:s.sites,used:s.reached,calls:s.calls,iterations:s.iterations,fixedStructural:arms.seed.workIns,fixedSemantic:arms.frozen.workIns})
 if(+id>=10)for(let i=1;i<=9;i++)assert.deepEqual(arms['p'+i],arms['c'+i])
}
csv('comparison.csv',summary)
csv('sites.csv',sites)
const results={instructions:sum(runs,x=>x.ins),tests:sum(runs,x=>x.tests),...by,linked:sites.length,used:sites.filter(x=>x.calls).length,semanticCalls:sum(sites,x=>x.calls),iterations:sum(sites,x=>x.iterations),extra:{tests:sum(extra,x=>x.tests),learned:sumArms(extra,'learned'),semantic:sumArms(extra,'semantic')}}
fs.writeFileSync('summary.json',JSON.stringify(results,null,2)+'\n')
console.log(results)
