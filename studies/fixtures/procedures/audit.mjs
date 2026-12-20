import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const read=n=>readFileSync(n,'utf8'),runs=JSON.parse(read('comparison.json')),extra=JSON.parse(read('extra.json'));
const keys=['sites','ins','workSites','workIns','procs','procIns','reached','procWorkIns','calls','setup','newCalls','withLoop','loopSites','branchSites','loadSites','storeSites','loads','stores'];
const header=['id','name','arm','instructions',...keys],rows=[header.join(',')],catalogs=new Map();
const all=new Set(),hot=new Set(),sizes=[];
function bodies(file){
 const lines=execFileSync('wasm-objdump',['-d',file+'.wasm'],{encoding:'utf8',maxBuffer:16e6}).split('\n');
 const fs={};let body;
 for(const line of lines){
  const m=line.match(/func\[(\d+)\].*:\s*$/);
  if(m){body=[];fs[m[1]]=body;continue}
  if(!body)continue;
  const raw=line.match(/^\s*[0-9a-f]+:\s*([0-9a-f ]+)\|/);
  if(raw)body.push(raw[1].replaceAll(' ',''));
 }
 return Object.fromEntries(Object.entries(fs).map(([k,b])=>[k,b.join('')]));
}
let checked=0;const columns=['fixed','growing','seed','learned'];
function totals(a,tag){return Object.fromEntries(keys.map(k=>[k,a.reduce((s,r)=>s+r.arms[tag][k],0)]))}
for(const r of runs){
 const dir=r.id+'/';
 for(const [tag,z] of Object.entries(r.arms)){
   rows.push([r.id,r.name,tag,r.ins,...keys.map(k=>z[k])].join(','));
   if(['fixed','growing'].includes(tag))continue;
   const linked=bodies(dir+tag),seen=new Set();
   for(const l of read(dir+tag+'.tsv').trim().split('\n').slice(1)){
    const [,parent,kind,ref,call]=l.split('\t');if(kind!=='proc'||seen.has(ref))continue;
    seen.add(ref);
    const [provider,label]=ref.split('.');
    if(!catalogs.has(provider))catalogs.set(provider,bodies('catalogs/'+provider));
    const binary=catalogs.get(provider)[label.slice(1)];
    assert(binary&&binary.endsWith('0b'));
    assert.equal(linked[call],binary,dir+tag+' '+ref);
    checked++;
   }
 }
 for(const s of JSON.parse(read(dir+'learned-trace.json'))){
  if(s.kind==='proc'){
   all.add(s.name);if(s.work)hot.add(s.name);sizes.push(s);
   if(s.work)assert.equal(s.visits[0],s.work);
  }
 }
}
const bySize=[6,10,16,24,32,64,100].map(min=>{const rows=sizes.filter(s=>s.ins>=min),live=rows.filter(s=>s.work);return {min,sites:rows.length,executed:live.length,distinct:new Set(live.map(s=>s.name)).size,visited:live.reduce((v,s)=>v+s.visits.filter(Boolean).length,0)}});
const summary={checked,all:all.size,active:hot.size,bySize,primary:Object.fromEntries(columns.map(c=>[c,totals(runs,c)])),followup:Object.fromEntries(columns.map(c=>[c,totals(extra,c)])),panel:['seed',...Array.from({length:9},(_,i)=>'p'+(i+1))].map(c=>totals(runs.slice(-3),c))};
writeFileSync('measures.csv',rows.join('\n')+'\n');
writeFileSync('totals.json',JSON.stringify(summary,null,2)+'\n');
console.log('Byte-identical linked procedure bodies verified',checked,'distinct used',hot.size);
console.table(columns.map(c=>{const x=summary.primary[c];return {arm:c,static:x.ins,visited:x.workIns,sites:x.workSites,stores:x.storeSites,loops:x.loopSites}}));
