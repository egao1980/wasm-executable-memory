import fs from 'node:fs'
import assert from 'node:assert/strict'
const load=f=>JSON.parse(fs.readFileSync(f+'.json')),sum=(a,k)=>a.reduce((n,x)=>n+(typeof k==='string'?x[k]:k(x)),0)
const write=(name,rows)=>fs.writeFileSync(name+'.csv',Object.keys(rows[0]).join(',')+'\n'+rows.map(r=>Object.values(r).join(',')).join('\n')+'\n')
const reached=x=>x.work?(x.kind==='expr'?x.ins:x.visits.filter(Boolean).length):0
const arms=['auto','rescan','two','online','warmFlat','warm']
function audit(extra){
 const runs=load(extra?'extra':'rerun'),sites=[],rows=[],totals={},examples=[],prefix=extra?'extra-':''
 for(const {id,name,tests,ins,arms:aa} of runs){
  const dir='linked/'+id+'/',trace=t=>load(dir+t+(extra?'-extra':'')+'-trace')
  const old=trace('auto')
  for(const tag of arms.slice(1)){
   const current=trace(tag),table=Object.fromEntries(fs.readFileSync(dir+tag+'-parents.tsv','utf8').trimEnd().split('\n').slice(1).map(line=>{const a=line.split('\t');return [a[0],a]}))
   for(const s of old){
    const cov=current.filter(y=>y.parent===s.parent&&y.start<=s.start&&y.end>=s.end)
    assert.equal(cov.length,1)
    const x=cov[0]
    if(!x.pair)assert.deepEqual([x.work,x.miss,x.visits,x.ops],[s.work,s.miss,s.visits,s.ops])
   }
   const unique=new Map()
   for(const x of current.filter(r=>r.pair)){
    const p=x.pair,m=table[x.name],text=m[11].slice(1,-1).split(/\s+/)
    assert.equal(text.length,x.end-x.start)
    const positions=[]
    for(const [i,t] of text.entries())if(/^[a-z]/.test(t)&&!t.includes('=')&&!/^(nan|inf)/.test(t))positions.push(x.start+i)
    assert.equal(positions.length,x.ins)
    const previous=old.filter(s=>s.parent===x.parent&&s.start>=x.start&&s.end<=x.end)
    const extraOps=positions.map(i=>!previous.some(z=>z.start<=i&&z.end>i))
    const net=extraOps.filter(Boolean).length
    assert.equal(net,x.ins-sum(previous,'ins'))
    const gap=extraOps.slice(p.left,p.left+p.gap).filter(Boolean).length
    const work=reached(x)-sum(previous,reached)
    if(x.work)assert.equal(reached(x),x.ins)
    const record={tag,id,name,site:x.site,fn:x.parent,start:x.start,end:x.end,label:x.name,kind:p.children.length===2?'pair':'single',children:p.children.join('+'),born:m[3].split(',').join('+'),support:p.prior.length,guarded:+p.guard,ins:x.ins,bridge:p.gap,newBridge:gap,netIns:net,reached:reached(x),netWork:work,calls:x.work,setup:x.setup,childCalls:p.executed,miss:x.miss,rule:m[9]}
    sites.push(record)
    if(tag==='online'&&x.work&&!unique.has(x.name)){
     unique.set(x.name,true)
     examples.push({...record,providers:m[4],source:m[11],arguments:m[10],guard:m[8],ops:x.ops})
    }
   }
   const selected=sites.filter(x=>x.id===id&&x.tag===tag)
   assert.equal(sum(selected,'netIns'),aa[tag].ins-aa.auto.ins)
   assert.equal(sum(selected,'netWork'),aa[tag].workIns-aa.auto.workIns)
  }
  const s=sites.filter(r=>r.id===id&&r.tag==='online')
  rows.push({id,name,tests,ins,baselineStatic:aa.auto.ins,onlineStatic:aa.online.ins,deltaStatic:aa.online.ins-aa.auto.ins,baseline:aa.auto.workIns,rescan:aa.rescan.workIns,two:aa.two.workIns,online:aa.online.workIns,delta:aa.online.workIns-aa.auto.workIns,warmFlat:aa.warmFlat.workIns,warm:aa.warm.workIns,sites:s.length,entered:s.filter(x=>x.calls).length,calls:sum(s,'calls'),children:sum(s,'childCalls'),bytes:aa.online.bytes-aa.auto.bytes})
 }
 for(const tag of arms){
  const all=sites.filter(r=>r.tag===tag),s=all.filter(r=>r.kind==='pair'),hot=s.filter(x=>x.calls)
  const count=(a)=>new Set(a.map(r=>r.rule)).size
  totals[tag]={...Object.fromEntries(['ins','workIns','sites','workSites','procs','reached','loopSites','bytes','miss'].map(k=>[k,sum(runs,r=>r.arms[tag][k])])),pairs:s.length,entered:hot.length,templates:count(s),activeTemplates:count(hot),
   gross:sum(s,'ins'),net:sum(s,'netIns'),bridge:sum(s,'newBridge'),workGross:sum(hot,'reached'),workNet:sum(s,'netWork'),workBridge:sum(hot,'newBridge'),calls:sum(s,'calls'),childCalls:sum(s,'childCalls'),positive:s.filter(r=>r.netIns>0).length,positiveHot:hot.filter(r=>r.netWork>0).length,positiveCalls:sum(hot.filter(r=>r.netWork>0),'calls'),singleSites:all.length-s.length,distinctChildren:new Set(s.flatMap(r=>r.children.split('+'))).size}
 }
 write(prefix+'comparison',rows);write(prefix+'sites',sites.map(({rule,...r})=>r))
 fs.writeFileSync(prefix+'examples.json',JSON.stringify(examples,null,2))
 return {instructions:sum(runs,'ins'),tests:sum(runs,'tests'),totals,rows}
}
const main=audit(false),extra=audit(true)
fs.writeFileSync('summary.json',JSON.stringify({main,extra},null,2))
console.log(main.totals.online,extra.totals.online)
for(const [k,v] of Object.entries(main.totals))console.log(k,v.ins,v.workIns,v.positiveCalls,v.templates,v.calls)
