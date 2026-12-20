// Evaluation service only. Emit examples from actual callers AFTER discovery.
// Only the resulting byte observations are visible to the linker.
import {read,seq,values,moduleAt} from './ports.mjs';
import fs from 'node:fs';
const probes=seq(24).map(k=>{
 let state=57513+k*14773;
 const rand=()=>((state=state*48271%2147483647)>>>9)&255;
 const buffers=seq(3).map(()=>seq(512).map(rand));
 const special=[[0],[255],[1,0,64,254,255,0],[65,66,10,32,97,123,55,13],[48,49,50,55],[1,2,3,4,5,6,7],[127,128,0,242],[32,65,66,67,10,255,0,49],[1,1,1,2,128],[9,10,11,12,13,32]][Math.floor(k/2)-1];
 if(special)buffers[0]=buffers[0].map((_,i)=>special[i%special.length]);
 return {n:4+k,buffers};
});
// Resolve observational collisions by single-byte interventions on uniform inputs.
const pos=[18432,32768,49152];
const examples=[],oracles=[];
for(const r of read('scoring/key').filter(r=>+r.index<60)){
 const wire=new WebAssembly.Instance(moduleAt('bank/'+r.opaque)).exports;
 const caller=new WebAssembly.Instance(moduleAt('scoring/oracle/'+r.opaque),{wire}).exports;
 const mem=Buffer.from(wire.memory.buffer);
 const ask=({n,buffers})=>{
    mem.fill(193,0,65536);buffers.forEach((a,i)=>mem.set(a,pos[i]));
    const result=caller.run(pos[0],pos[1],n,pos[2]);
    return {ret:values(result)[0],memory:pos.map(p=>mem.subarray(p,p+512).toString('base64'))};
 };
 oracles.push(ask);
 const answers=probes.map(ask);
 examples.push({build:r.bank,query:+r.index,answers});
}
const additions=[];
for(const [i,e] of examples.entries()){
 const j=examples.findIndex(a=>a.query!==e.query&&a.build===e.build&&JSON.stringify(a.answers)===JSON.stringify(e.answers));
 if(j<0)continue;
 search:for(const init of [0,255])for(let k=0;k<128;k++){
  const t={n:32,buffers:probes[0].buffers.map(a=>a.slice())};
  t.buffers[0].fill(init);t.buffers[0][k]^=255;
  if(JSON.stringify(oracles[i](t))===JSON.stringify(oracles[j](t)))continue;
  probes.push(t);examples.forEach((a,u)=>a.answers.push(oracles[u](t)));
  additions.push({n:t.n,init,k});break search;
 }
}
console.log('Extra probes',additions);
fs.writeFileSync('blind/examples.json',JSON.stringify({probes,pos,examples}));
