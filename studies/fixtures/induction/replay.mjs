import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {exercise as main} from './prior/baseline/workloads.mjs';
import {exercise as more} from './prior/baseline/extra-workloads.mjs';
process.chdir('prior/baseline')
const previous=JSON.parse(readFileSync('../'+(process.argv.includes('--extra')?'extra':'rerun')+'.json'))
const extra=process.argv.includes('--extra'), exercise=extra?more:main;
const read=n=>readFileSync(n),json=n=>JSON.parse(read(n)),sha=b=>createHash('sha256').update(b).digest('hex');
const tsv=n=>read(n+'.tsv').toString().trim().split('\n').slice(1).map(r=>r.split('\t'));
const mod=n=>new WebAssembly.Module(read(n+'.wasm')),pool={},catalog={},runs=[],source=json('mapping.json');
const baseline=json('results.json'),sum=(rows,fn)=>rows.reduce((a,r)=>a+fn(r),0);
const memoryFields=host=>Object.values(host).flatMap(m=>Object.values(m)).filter(x=>x instanceof WebAssembly.Memory);
const isNew=s=>/^s\d\d\./.test(s);
const originalRun=json('comparison.json'),validated=json('validation.json').accepted
function isSemantic(r){return r.name.includes(':')}
const induced=r=>/^u\d+\./.test(r.name),adapter=r=>induced(r)||r.name.includes('@')
function newSites(tag,dir,prefix){
 const models=tag==='family'?{}:Object.fromEntries(tsv(dir+tag+'-models').map(row=>[row[0],row]))
 let last=-1,stop=0;
 return tsv(dir+tag).map(([site,parent,kind,name,callee,start,end,n,instructions,args,writes],idx)=>{
   assert.equal(idx+1,+site);
   if(last===+parent)assert(stop<=+start);
   last=+parent;stop=+end;
   if(isNew(name))assert(+name.slice(1,3)<=prefix);
   const ops=instructions.split(',');
   if(induced({name})){
    const [label,num,src,support]=models[name]
    assert.equal(label,'u'+num+'.'+name.split('.')[1])
    const providers=src.split(',')
    assert(tag==='literal' || (new Set(providers).size>=2&&+support>=2))
    for(const m of providers)if(/^s\d\d$/.test(m))assert(+m.slice(1)<=(tag==='seeded'?0:prefix))
    if(tag==='loops')assert(ops.includes('loop'))
   }else if(name.includes('@')){
    const [provider,target,family]=name.split('@')
    if(isNew(provider))assert(+provider.slice(1,3)<=prefix)
    assert(+target.slice(1,3)<=+dir.match(/(\d+)\/$/)[1])
    const row=tsv('pool/'+target.split('.')[0]).find(r=>r[0]===target)
    assert.deepEqual(row[5].split(',').filter(op=>op!=='end'&&op!=='else'),ops)
    assert.equal(row[5].split(',').length,+n)
   }else if(name.includes(':')){
    const [provider,target]=name.split(':')
    assert(validated.some(m=>m.target===target&&m.provider===provider))
    const row=tsv('pool/'+target.split('.')[0]).find(r=>r[0]===target)
    assert.deepEqual(row[5].split(',').filter(op=>op!=='end'&&op!=='else'),ops)
    assert.equal(row[5].split(',').length,+n)
   }else if(kind==='proc'){
    const [m,label]=name.split('.');
    const table=catalog[m]??=Object.fromEntries(tsv('catalogs/'+m).map(row=>[row[0],row]));
    assert(table[label],name);
    const body=table[label][5].replace(/[()]/g,' ').trim().split(/\s+/).filter(s=>/^[a-z]/.test(s)&&!/^((offset|align)=|result$|i32$|f32$|f64$|i64$|nan|inf)/.test(s));
    assert.deepEqual(body.filter(s=>!['else','end'].includes(s)),ops);
    assert.equal(body.length,+n);
   }
   return {site:+site,parent:+parent,miss:0,initMiss:0,start:+start,end:+end,kind,name,callee:+callee,ins:+n,ops,work:0,setup:0,visits:Array(ops.length).fill(0)}
 })
}
function report(rows){
 const procs=rows.filter(r=>r.kind==='proc'),hot=rows.filter(r=>r.work),used=procs.filter(r=>r.work);
 const press=(test)=>sum(used,r=>sum(r.ops.map((op,i)=>test(op,r,i)?r.visits[i]:0),x=>x));
 const loops=used.filter(r=>r.ops.includes('loop'));
 const touched=(test)=>used.filter(r=>r.ops.some((op,i)=>test(op)&&r.visits[i])).length;
 const store=op=>op.includes('.store')||op==='memory.copy'||op==='memory.fill',load=op=>op.includes('.load')||op==='memory.copy';
 return {sites:rows.length,ins:sum(rows,r=>r.ins),workSites:hot.length,
  workIns:sum(hot,r=>r.kind==='expr'?r.ins:r.visits.filter(Boolean).length),
  procs:procs.length,procIns:sum(procs,r=>r.ins),unique:new Set(procs.map(r=>r.name)).size,
  reached:used.length,active:new Set(used.map(r=>r.name)).size,
  procWorkIns:sum(used,r=>r.visits.filter(Boolean).length),
  calls:sum(used,r=>r.work),setup:sum(procs,r=>r.setup),newCalls:sum(used.filter(r=>isNew(r.name)),r=>r.work),
  withLoop:procs.filter(r=>r.ops.includes('loop')).length,
  loopSites:touched(o=>o==='loop'),loopCalls:press(o=>o==='loop'),
  iterations:press((o,r,i)=>i>0&&r.ops[i-1]==='loop'),
  loopStoreSites:loops.filter(r=>r.ops.some((op,i)=>store(op)&&r.visits[i])&&r.ops.some((op,i)=>op==='loop'&&r.visits[i])).length,
  branchSites:touched(o=>['br','if','br_if'].includes(o)),branchOps:press(o=>['br','if','br_if'].includes(o)),
  loadSites:touched(load),loads:press(load),storeSites:touched(store),stores:press(store)};
}
for(const rec of baseline){
 const id=rec.id,dir=id+'/';
 if(extra?!['06','08','09','12'].includes(id):process.argv.length>2&&!process.argv.slice(2).includes(id))continue;
 assert.equal(sha(read(dir+'original.wasm')),source[id].sha256);
 assert.equal(sha(read(dir+'masked.wasm')),source[id].maskedSha256);
 const item={id,name:source[id].package,ins:rec.instructions,tests:rec.tests,arms:{}};
 let ref;
 for(const tag of ['original','family','loops','seeded','literal','free','only','auto']){
  const orig=tag==='original',family=!orig,root=orig?dir:(tag==='family'?'../linked/':'../../linked/')+dir;
  const prefix=['prior','frozen'].includes(tag)?0:+id-1;
  const rows=orig?[]:newSites(tag,root,prefix),shadow=family||rows.some(isSemantic),calls=[];
  for(const build of orig?[tag]:[tag,tag+'-hits',...(shadow?[tag+'-shadow']:[])]){
   const trace=build!==tag;
   if(trace)assert.deepEqual(tsv(root+build),tsv(root+tag).map(r=>{if(r[2]==='proc')r[4]=String(+r[4]+1);return r}));
   const m=mod(root+build),banks={},memories=new Set(),snapshots=[];
   for(const {name,kind} of WebAssembly.Module.exports(m))assert(kind);
   for(const r of rows)if(r.kind==='expr'){
     const name=r.name.split('.')[0];
     banks[name]=pool[name]??=new WebAssembly.Instance(mod('bank/'+name)).exports;
   }
   let active=false,site=null,at=-1;
   const hit=n=>{
    if(n>0){site=rows[n-1];if(active)site.work++;else site.setup++}
    else if(active){const i=-1-n;if(site.kind!=='proc'||i>=site.visits.length)throw Error('invalid probe '+n);site.visits[i]++}
   };
   const counts=rows.map(()=>[0,0,0,0,0,0])
   const traceHit=n=>{
    if(n>0){at=n-1;counts[at][+active]++}
    if(n===-10001||n===-10002){
      assert(adapter(rows[at]))
      counts[at][(n===-10001?2:4)+Number(active)]++
      if(build.endsWith('-shadow')&&n===-10002){
        if(active){site.work--;site.miss++}else{site.setup--;site.initMiss++}
      }
      return
    }
    if(!shadow||build.endsWith('-shadow'))hit(n)
   }
   const make=(host={})=>{
     const e=new WebAssembly.Instance(m,{...host,...banks,test:{hit:traceHit}}).exports;
     for(const memory of memoryFields({...host,actual:e}))memories.add(memory);
     return e
   };
   const work=fn=>{
    active=true;try{return fn()}finally{active=false}
   };
   const out=exercise(id,make,work);
   if(trace)calls.push(counts)
   if(extra)item.tests=out.length;else assert.equal(out.length,rec.tests);
   assert(memories.size>0);
   for(const mem of memories)snapshots.push([mem.buffer.byteLength,sha(new Uint8Array(mem.buffer))]);
   if(orig){ref={out,snapshots};item.memory=snapshots;item.output=sha(JSON.stringify(out))}
   else{
    assert.deepEqual(out,ref.out,id+' '+build+' outputs');
    assert.deepEqual(snapshots,ref.snapshots,id+' '+build+' final memory');
   }
  }
  if(!orig){
   const totals=report(rows);
   rows.forEach((r,i)=>{if(adapter(r)){
    const [init,w,fastInit,fast,slowInit,slow]=calls[0][i]
    assert.equal(w,fast+slow);assert.equal(init,fastInit+slowInit)
    assert.equal(fast,r.work);assert.equal(slow,r.miss)
   }})
   if(shadow)assert.deepEqual(calls[0],calls[1],id+' '+tag+' shadow call mismatch')
   if(tag==='family'){const saved=previous.find(x=>x.id===id).arms.family
    for(const k in totals)assert.equal(totals[k],saved[k])}
   writeFileSync('../../linked/'+dir+tag+(extra?'-extra':'')+'-trace.json',JSON.stringify(rows)+'\n')
   item.arms[tag]={...totals,bytes:read(root+tag+'.wasm').length,induced:report(rows.filter(induced)),miss:sum(rows.filter(induced),r=>r.miss)}

  }
 }
 runs.push(item);
 const {family:g,auto:h}=item.arms;
 console.log(id,item.name,item.tests,'static',g.ins,h.ins,'reached',g.workIns,h.workIns,'procedures',h.reached,'loops',h.loopSites,'writes',h.storeSites,'calls',h.calls);
}
if(extra||runs.length===12)writeFileSync(extra?'../../extra.json':'../../rerun.json',JSON.stringify(runs,null,2)+'\n');
