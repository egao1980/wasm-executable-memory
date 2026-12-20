import fs from 'node:fs'
import assert from 'node:assert/strict'
import {tasks} from './challenge/tasks.mjs'
const read=f=>fs.readFileSync('checks/'+f,'utf8'),json=f=>JSON.parse(read(f+'.json'))
const trials=json('trials'),forms=json('forms'),admitted=read('verifiedprobe.txt').trim().split('\n')
const counts=read('countsprobe.csv').trim().split('\n').slice(1).map(s=>s.split(','))
const arms=[...new Set(trials.map(t=>t.arm))],ids=[...new Set(trials.map(t=>t.id))]
const paths=[]
for(const f of forms){
 const path='apps/p'+f.n+'-'+f.id
 f.path=path
 f.pass=admitted.includes(path)
 if(f.pass){
  f.bytes=fs.statSync(path+'.wasm').size
  f.calls=+counts.find(r=>r[0]===path)[1]
  paths.push('('+f.n+' "'+f.id+'" '+f.ops+' '+f.bytes+' '+f.expr+')')
 }
}
fs.writeFileSync('checks/admitted.sexp',paths.join('\n')+'\n')
for(const [i,t] of json('transcripts').entries()){
 const r=trials[i],f=forms.find(f=>f.n===r.nPlan)
 assert.equal(t.id,r.id)
 assert.equal(t.n,r.n)
 const oracle=tasks.find(k=>k.id===t.id).oracle
 for(const [p,v] of t.queries)assert.equal(v,oracle(p>>>8,p&255))
 r.pass=!!f?.pass
 r.reused=!!(r.pass&&f.calls)
 r.outcome=r.pass?'verified':f?'rejected':r.kind
}
const token=t=>t.id+'-'+t.seed
const common=group=>new Set(trials.filter(t=>t.arm===group[0]&&t.pass&&group.every(a=>trials.some(r=>r.arm===a&&r.pass&&token(t)===token(r)))).map(token))
const paired=common(['cold','semantic']),shared=common(arms)
const sum=t=>t.reduce((s,x)=>s+x.n,0)
const stats=arms.map(arm=>{
 const a=trials.filter(t=>t.arm===arm),ok=a.filter(t=>t.pass)
 return {arm,verified:ok.length,refused:a.filter(t=>t.outcome==='rejected').length,abstained:a.filter(t=>t.outcome==='abstain').length,limit:a.filter(t=>t.outcome==='budget').length,total:sum(a),successful:sum(ok),paired:['cold','semantic'].includes(arm)?sum(a.filter(r=>paired.has(token(r)))):null,allMatched:sum(a.filter(r=>shared.has(token(r)))),reuse:ok.filter(t=>t.reused).length}
})
const breakdown=ids.map(id=>{
 const match=trials.filter(t=>t.id===id&&paired.has(token(t)))
 const n=arm=>sum(match.filter(t=>t.arm===arm))
 return {id,pairs:match.length/arms.length,cold:n('cold'),semantic:n('semantic'),saved:n('cold')-n('semantic')}
})
const report={matched:paired.size,common:shared.size,stats,breakdown,trials,forms}
console.table(stats);console.table(breakdown);console.log('paired',paired.size,'all arms',shared.size)
fs.writeFileSync('results.json',JSON.stringify(report,null,2)+'\n')
for(const [key,arr] of Object.entries({stats,breakdown,trials})){
 const keys=Object.keys(Object.assign({},...arr))
 fs.writeFileSync(key+'.csv',[keys.join(','),...arr.map(r=>keys.map(k=>r[k]??'').join(','))].join('\n')+'\n')
}
