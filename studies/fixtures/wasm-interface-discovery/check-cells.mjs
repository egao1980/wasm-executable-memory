import {obs,read,seq,moduleAt,host,values} from './ports.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const rows=read('scoring/suite'),suite=Object.fromEntries(rows.map(r=>[r.opaque,r]));
const {pairs:matches,screen,extended}=JSON.parse(fs.readFileSync('matches.json'));
const hidden=Object.fromEntries(read('scoring/witness').map(r=>[r.opaque,+r.trigger]));
let state=175117;
const rand=()=>state=state*16807%2147483647;
const vec=Buffer.alloc(65536);
for(let i=0;i<vec.length;i++)vec[i]=(rand()>>8)&255;
const mem=wire=>Buffer.from(wire.memory.buffer);
let count=0;
const records=['query,donor,q_layout,d_layout,same_function,passed257,first_bad,screen,sweep,witness,valid'];
for(const [a,b,name] of matches){
 const q=host('opaque/'+a,a),wire=host('opaque/'+b,b);
 const run=new WebAssembly.Instance(moduleAt('compiled/'+name),{wire}).exports.run;
 const x=mem(q),y=mem(wire),o=obs[a];
 let bad=-1;
 const trigger=hidden[a]??hidden[b];
 for(let k=0;k<257+Number(trigger!==undefined);k++){
   const at=rand()%65536;
   vec.copy(x,0,at);vec.copy(x,65536-at,0,at);
   if(k<2)x.fill(k?255:0,0,65536);
   const next=()=>k<2?(k?-1:0):((rand()<<13)^rand());
   const args=o.params.map((t,i)=>i in o.roots?2048+4096*i+rand()%1000:t==='i64'?BigInt.asIntN(64,BigInt(next())<<32n|BigInt(next()>>>0)):next());
   const moves=Object.entries(o.roots).map(([i,p])=>[p,args[i]]);
   for(const e of o.edges){
     const src=moves.find(([p])=>e.at>=p&&e.at<p+1024),to=54000+rand()%5000;
     x.writeUInt32LE(to,src?src[1]+e.at-src[0]:e.at);moves.push([e.to,to]);
   }
   if(k===257){
    for(const p of o.inputs)if('addr' in p){
     const src=moves.find(([base])=>p.addr>=base&&p.addr<base+1024);
     x.writeUInt32LE(trigger>>>0,src?src[1]+p.addr-src[0]:p.addr);
    }else args[p.arg]=o.params[p.arg]==='i64'?BigInt.asIntN(64,BigInt(trigger>>>0)*4294967297n):trigger;
   }
   x.copy(y);
   const expected=values(q.f(...args));
   try{
    const actual=values(run(...args));
    if(!x.equals(y)||actual.length!==expected.length||expected.some((v,j)=>v!==actual[j])){bad=k;break}
   }catch(e){if(!(e instanceof WebAssembly.RuntimeError))throw e;bad=k;break}
   count++;
 }
 records.push([a,b,suite[a].kind,suite[b].kind,+(suite[a].family===suite[b].family),+(bad<0||bad===257),bad,+screen.includes(name),+extended.includes(name),+(bad===257),+(bad<0)].join(','));
}
fs.writeFileSync('bridges.csv',records.join('\n')+'\n');
const explain=['opaque,kind,logical_inputs,logical_outputs,params,returns,mode,inferred_inputs,inferred_outputs,attempts'];
for(const r of rows){
 const o=obs[r.opaque];
 assert.equal(+r.arguments,o.params.length);assert.equal(+r.returns,o.results.length);
 explain.push([r.opaque,r.kind,r.inputs,r.outputs,r.arguments,r.returns,o.mode,o.inputs?.length??'',o.outputs?.length??'',o.calls].join(','));
}
fs.writeFileSync('interfaces.csv',explain.join('\n')+'\n');
console.log({bridges:matches.length,count,failed:records.slice(1).filter(r=>r.endsWith(',0')).length});
