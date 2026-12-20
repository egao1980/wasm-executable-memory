import {readFileSync,writeFileSync,existsSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {exercise} from './workloads.mjs';
const read=n=>readFileSync(n),json=n=>JSON.parse(read(n)),lines=n=>read(n).toString().trim().split('\n');
const sha=b=>createHash('sha256').update(b).digest('hex');
const check=n=>lines(n).forEach(l=>{const [hash,file]=l.split('  ');assert.equal(sha(read(file)),hash,file)});
const wasm=n=>new WebAssembly.Module(read(n+'.wasm'));
const ids=readdirSync('.').filter(d=>/^\d\d$/.test(d)).sort();
const sources=json('mapping.json'),all=[];
const catalog={};
const tsv=n=>lines(n+'.tsv').slice(1).map(l=>l.split('\t'));
const get=name=>catalog[name]??=new WebAssembly.Instance(wasm('bank/'+name)).exports;
const learned=name=>/^s\d\d$/.test(name);
const arrSum=(a,k)=>a.reduce((s,r)=>s+r[k],0);
const distinct=(rs,k)=>new Set(rs.map(r=>r[k])).size;
function metrics(rows){
 const hit=rows.filter(r=>r.work+r.setup>0),work=rows.filter(r=>r.work>0);
 return {sites:rows.length,ins:arrSum(rows,'instructions'),reached:hit.length,active:distinct(hit,'helper'),activeIns:arrSum(hit,'instructions'),work:arrSum(hit,'work'),setup:arrSum(hit,'setup'),workSites:work.length,workIns:arrSum(work,'instructions'),workHelpers:distinct(work,'helper')};
}
check('start.sha256');
for(const id of ids){
 const folder=id+'/';
 check(folder+'locked.sha256');
 for(const ext of ['wasm','tsv'])assert.deepEqual(read('bank/s'+id+'.'+ext),read(folder+'shapes.'+ext));
 if(process.argv.length>2&&!process.argv.slice(2).includes(id))continue;
 const key=sources[id],stats=json(folder+'blind.json');
 assert.equal(sha(read(folder+'original.wasm')),key.sha256);
 assert.equal(sha(read(folder+'masked.wasm')),key.maskedSha256);
 const plans=tsv(folder+'blind').concat(existsSync(folder+'panel/blind.tsv')?tsv(folder+'panel/blind'):[]);
 const sort=rows=>rows.map(r=>r.slice(1).join('\t')).sort();
 const report={...stats,runs:{}};
 let reference;
 for(const tag of ['original','fixed','growing',...Array.from(new Set(plans.map(r=>r[0]))).filter(t=>t.startsWith('p'))].concat(existsSync(folder+'panel/blind.tsv')?Array.from({length:ids.length-3},(_,j)=>'p'+(j+1)):[]).filter((s,i,a)=>a.indexOf(s)===i)){
  const orig=tag==='original';
  const prefix=orig||tag==='fixed'?0:tag==='growing'?+id-1:+tag.slice(1);
  assert(prefix<+id);
  const sites=orig?[]:tsv(folder+tag);
  assert.deepEqual(sort(sites),sort(plans.filter(r=>r[0]===tag)));
  const counts=sites.map(([i,parent,k,m,f,ops,size],j)=>{
   assert.equal(j+1,+i);
   if(learned(m))assert(+m.slice(1)<=prefix);
   return {site:+i,parent:+parent,k:+k,provider:m,helper:m+'.'+f,ops:+ops,instructions:+size,work:0,setup:0};
  });
  for(const name of orig?[tag]:[tag,tag+'-hits']){
   if(name!==tag)assert.deepEqual(tsv(folder+name),sites);
   const mod=wasm(folder+name),helpers=Object.fromEntries([...new Set(sites.map(r=>r[3]))].map(m=>[m,get(m)]));
   const deps=WebAssembly.Module.imports(mod).filter(d=>Object.hasOwn(helpers,d.module));
   assert.deepEqual(new Set(deps.map(d=>d.module+'.'+d.name)),new Set(counts.map(r=>r.helper)));
   assert.equal(deps.length,distinct(counts,'helper'));
   let phase='setup';
   const instantiate=(host={})=>new WebAssembly.Instance(mod,{...host,...helpers,test:{hit(n){counts[n-1][phase]++}}}).exports;
   const run=fn=>{phase='work';try{return fn()}finally{phase='setup'}};
   const out=exercise(id,instantiate,run);
   assert(Array.isArray(out)&&out.length);
   if(orig){reference=out;report.tests=out.length;report.example=String(out[0]).slice(0,80)}
   else assert.deepEqual(out,reference,id+'/'+name);
  }
  if(!orig){
   const a=metrics(counts),b=metrics(counts.filter(r=>learned(r.provider)));
   if(stats[tag])assert.equal(stats[tag].ins,a.ins);
   report.runs[tag]={prefix,all:a,learned:b};
   if(!tag.startsWith('p'))writeFileSync(folder+tag+'-calls.json',JSON.stringify(counts,null,1)+'\n');
  }
 }
 const f=report.runs.fixed.all,g=report.runs.growing.all,n=report.runs.growing.learned;
 console.log(id,report.tests,'cases',f.reached,'→',g.reached,'sites',f.workIns,'→',g.workIns,'work instructions',n.work,'new work calls',n.setup,'new setup calls');
 all.push(report);
}
if(all.length===ids.length)writeFileSync('results.json',JSON.stringify(all,null,2)+'\n');
