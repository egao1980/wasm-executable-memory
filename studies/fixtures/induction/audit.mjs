import fs from 'node:fs'
import assert from 'node:assert/strict'
const load=f=>JSON.parse(fs.readFileSync(f+'.json')),sum=(xs,f)=>xs.reduce((n,x)=>n+f(x),0)
const csv=(f,rs)=>fs.writeFileSync(f+'.csv',Object.keys(rs[0]).join(',')+'\n'+rs.map(r=>Object.values(r).join(',')).join('\n')+'\n')
const hit=x=>!x.work?0:x.kind==='expr'?x.ins:x.visits.filter(Boolean).length
const newRegion=r=>/^u\d+\./.test(r.name)
function audit(extra){
 const runs=load(extra?'extra':'rerun'),sites=[],rows=[],prefix=extra?'extra-':'',arms={},meta=[]
 const group=(s)=>({sites:s.length,used:s.filter(x=>x.calls).length,...Object.fromEntries(['netIns','netWork','calls','miss','ins','workIns'].map(k=>[k,sum(s,r=>r[k])]))})
 const models=new Set(),used=new Set(),shapes=new Set()
 for(const {id,name,ins,tests,arms:{family:a,auto:b,loops:c,seeded:d,literal:l,free:f,only:o}} of runs){
  const root='linked/'+id+'/',trace=tag=>load(root+tag+(extra?'-extra':'')+'-trace'),base=trace('family'),next=trace('auto')
  const index=Object.fromEntries(fs.readFileSync(root+'auto-models.tsv','utf8').trimEnd().split('\n').slice(1).map(line=>{const r=line.split('\t');return [r[0],r]}))
  for(const x of base){
   const cover=next.filter(y=>y.parent===x.parent&&y.start<=x.start&&y.end>=x.end)
   assert.equal(cover.length,1)
   const y=cover[0]
   if(!newRegion(y))assert.deepEqual([x.name,x.work,x.visits],[y.name,y.work,y.visits])
  }
  for(const x of next.filter(newRegion)){
   const old=base.filter(y=>y.parent===x.parent&&y.start>=x.start&&y.end<=x.end)
   const [,kernel,src,support,params,conditions,plan,bindings,guard,body,target]=index[x.name]
   const type=x.ops.includes('loop')?'loop':x.ops.some(o=>['block','if','br_if','br'].includes(o))?'branch':x.ops.some(o=>o.includes('store')||o.startsWith('memory.'))?'write':'read'
   models.add(body);if(x.work)used.add(body)
   const relation=/tie|fixed/.test(conditions),check=relation?'inferred':conditions.includes('nowrap')?'overflow':'static'
   const row={id,name,site:x.site,model:x.name,type,check,examples:+support,sources:src.split(',').length,parameters:+params,ties:plan.split('(tie ').length-1,constants:plan.split('(fixed ').length-1,ins:x.ins,workIns:hit(x),netIns:x.ins-sum(old,z=>z.ins),netWork:hit(x)-sum(old,hit),calls:x.work,miss:x.miss,setup:x.setup,parent:x.parent,start:x.start,end:x.end}
   sites.push(row)
   if(relation||type==='loop'||(x.work&&row.ties))meta.push({...row,src,plan,bindings,guard,body,target})
  }
  const s=group(sites.filter(x=>x.id===id))
  assert.equal(s.netIns,b.ins-a.ins)
  assert.equal(s.netWork,b.workIns-a.workIns)
  assert.equal(s.calls,b.induced.calls)
  rows.push({id,name,ins,tests,beforeStatic:a.ins,afterStatic:b.ins,netIns:s.netIns,before:a.workIns,loopOnly:c.workIns,seeded:d.workIns,literal:l.workIns,free:f.workIns,only:o.workIns,after:b.workIns,netWork:s.netWork,sites:s.sites,used:s.used,calls:s.calls,miss:s.miss,bytes:b.bytes-a.bytes})
 }
 for(const k of ['family','loops','seeded','literal','free','only','auto'])arms[k]=Object.fromEntries(['ins','workIns','procs','reached','withLoop','loopSites','workSites','sites','bytes','miss'].map(f=>[f,sum(runs,r=>r.arms[k][f])]))
 const by=key=>Object.fromEntries([...new Set(sites.map(r=>r[key]))].map(v=>[v,group(sites.filter(r=>r[key]===v))]))
 csv(prefix+'comparison',rows);csv(prefix+'sites',sites)
 fs.writeFileSync(prefix+'examples.json',JSON.stringify(meta,null,2))
 return {tests:sum(rows,r=>r.tests),instructions:sum(rows,r=>r.ins),kernels:models.size,usedKernels:used.size,arms,all:group(sites),type:by('type'),check:by('check'),rows}
}
const main=audit(false),extra=audit(true)
fs.writeFileSync('summary.json',JSON.stringify({main,extra},null,2))
console.log({...main,rows:undefined},extra.all)
