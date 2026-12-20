// Oracle and accounting run outside the learner process. No solutions or oracle code cross the boundary.
import {tasks} from './challenge/tasks.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const tests=tasks.filter(t=>t.split==='test')
const arms=['cold','structural','base','semantic','shuffled','ascending','dyadic']
const seeds=Array.from({length:10},(_,i)=>Math.imul(0x9e3779b1,i+1)>>>0)
const out=[],ranks={},first=new Map()
for(const arm of arms){
 const permit=['cold','ascending','dyadic'].includes(arm)?[]:arm==='structural'?['terms.txt']:['lib.csv','lib.wasm']
 const proc=spawn(process.execPath,['--permission','--allow-fs-read=active.mjs',...permit.map(f=>'--allow-fs-read='+f),'active.mjs',arm],{cwd:'blind',stdio:['pipe','pipe','inherit'],env:{}})
 const closed=once(proc,'close')
 const lines=createInterface({input:proc.stdout})[Symbol.asyncIterator]()
 const send=v=>proc.stdin.write(JSON.stringify(v)+'\n')
 async function receive(){const row=await lines.next();assert.ok(!row.done);return JSON.parse(row.value)}
 ranks[arm]=(await receive()).order
 for(const seed of seeds)for(const t of tests){
   const queries=[],seen=new Set()
   send(seed)
   while(true){
     const v=await receive()
     if(!Array.isArray(v)){
        assert.equal(queries.slice(0,8).filter(a=>a[2]==='initial').length,8)
        const prefix=queries.slice(0,8).map(a=>a[0])
        if(!first.has(seed))first.set(seed,prefix)
        assert.deepEqual(prefix,first.get(seed))
        out.push({id:t.id,seed,arm,n:queries.length,queries,...v})
        break
     }
     const [p,why]=v
     assert.ok(Number.isInteger(p)&&p>=0&&p<65536&&!seen.has(p)&&queries.length<512)
     seen.add(p)
     const y=t.oracle(p>>>8,p&255)
     queries.push([p,y,why]);send(y)
   }
 }
 send(null);proc.stdin.end();assert.equal((await closed)[0],0)
 const rows=out.filter(r=>r.arm===arm)
 console.log(arm,ranks[arm].slice(0,12),tests.map(t=>{const a=rows.filter(r=>r.id===t.id);return [t.id,a.filter(r=>r.e!=null).length,a.reduce((s,r)=>s+r.n,0)/10]}))
}
fs.writeFileSync('checks/ranks.json',JSON.stringify(ranks))
fs.writeFileSync('checks/transcripts.json',JSON.stringify(out)+'\n')
