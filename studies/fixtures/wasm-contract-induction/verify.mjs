// V8 checks the actual portable caller against the unmodified compiler module.
// Equivalence classes use exact bytes, with no learned or source labels.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const builds = ['apple0','apple2','llvmz','llvm2','zigfast','zigsmall'];
const id = j=>'p'+String(j).padStart(3,'0');
const instance = p => new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(p))).exports;
const fixtures = Array.from({length:128}, (_,k)=>{
  let state = 39709 + k*997;
  function rand(){state=(state*48271)%2147483647; return (state>>>7)&255;}
  const n=k<13?[0,1,2,3,4,7,8,15,16,31,32,63,64][k]:1+rand()%64;
  const x=(k%2?16384:24576)+((k*29)%128)*8, y=(k%2?32768:4096)+((k*43)%128)*8;
  const init = Buffer.alloc(65536, 193);
  for(let i=0;i<512;i++){
    init[x+i]=rand();init[y+i]=rand();
    switch(k%16){
      case 0:init[x+i]=0;break;
      case 1:init[x+i]=255;break;
      case 2:init[x+i]=i%4===0?255:rand()%200;break;
      case 3:init[x+i]=[65,98,57,48,10,13,32,65][i%8];break;
      case 4:init[x+i]=[0,1,15,16,127,128,129,235,236,254,255][i%11];break;
      case 5:init[x+i]=(i>>>2)%6;break;
      case 6:init[x+i]=rand()%3;break;
      case 7:init[x+i]=rand()%93+32;break;
      case 8:init[x+i]=n-i;break;
    }
  }
  return {n,x,y,init};
});
// Another 64 fixtures. Alternate random inputs with near-uniform buffers,
// vary all initial guard bytes, and relocate the disjoint data buffers again.
for(let k=0;k<64;k++){
 let seed=9053+991*k;
 const next=()=>((seed=(seed*48271)%2147483647)>>>9)&255;
 const n=1+k,x=8192+(k%19)*16,y=40960+(k%37)*8;
 const init=Buffer.alloc(65536,next());
 for(let j=0;j<512;j++){init[x+j]=k%3===0?next():k%3===1?255:0;init[y+j]=next();}
 init[x+next()%n]^=255;
 fixtures.push({n,x,y,init});
}
const read=file=>{
 const [head,...rows]=fs.readFileSync(file+'.csv','utf8').trim().split('\n');
 const keys=head.split(',');
 return rows.map(r=>Object.fromEntries(r.split(',').map((v,i)=>[keys[i],v])));
};
// Fresh coverage of every legal length, independent memory canaries and positions.
for(let n=0;n<=64;n++){
 let state=81439+829*n;
 const next=()=>((state=(state*16807)%2147483647)>>>11)&255;
 const init=Buffer.alloc(65536,next()),x=26000+8*n,y=36000+16*n;
 for(let i=0;i<512;i++){init[x+i]=next();init[y+i]=next()}
 for(let i=12288;i<14336;i++)init[i]=next();
 fixtures.push({n,x,y,init});
}
const methods=['changes','certain','first','both','branch','transfer'];
const key=read('scoring/key'),decisions=methods.flatMap(read);
const order=new Map(read('scoring/order').map(r=>[r.opaque,Number(r.exposed_pointer)]));
const refs=Object.fromEntries(builds.map(b=>[b,instance('build/'+b+'.wasm')]));
const modules=new Map(),adapters=new Map();
const load=(path,map)=>{
 if(!map.has(path))map.set(path,new WebAssembly.Module(fs.readFileSync(path+'.wasm')));
 return map.get(path);
};
function check(a,i,label,tag,dir='adapters',bank='bank'){
 const ref=refs[a],wire=new WebAssembly.Instance(load(bank+'/'+label,modules)).exports;
 const binding=dir==='adapters'&&order.get(label)?{memory:wire.memory,f:(a,b)=>wire.f(b,a)}:wire;
 const app=new WebAssembly.Instance(load(dir+'/'+tag,adapters),{wire:binding}).exports;
 const src=Buffer.from(ref.memory.buffer,0,65536),dst=Buffer.from(wire.memory.buffer,0,65536);
 const shadow=Buffer.from(wire.memory.buffer,65536,2048),empty=Buffer.alloc(2048);
 let fails=0, first=-1, reason='';
 fixtures.forEach(({x,y,n,init},k)=>{
  const z=49152+(k*113)%4096;
  init.copy(src);init.copy(dst);
  const expected=ref[id(i)](x,y,n);
  for(let j=0;j<n;j++)src[z+j]=(src[y+j]+2*init[x+j])&255;
  if(ref.__stack_pointer)assert.equal(ref.__stack_pointer.value,65536);
  const end=ref.__stack_pointer?64512:65536;
  let error='';
  try{
   const [val,byte]=app.run(x,y,n,z);
   if(val!==expected)error='return';
   else if(byte!==src[y]||!src.subarray(y,y+512).equals(dst.subarray(y,y+512)))error='primary';
   else if(!src.subarray(z,z+n).equals(dst.subarray(z,z+n)))error='secondary';
   else if(!dst.subarray(0,y).equals(init.subarray(0,y))||
     !dst.subarray(y+512,z).equals(init.subarray(y+512,z))||
     !dst.subarray(z+n).equals(init.subarray(z+n))||
     !src.subarray(0,end).equals(dst.subarray(0,end))||!empty.equals(shadow))error='guard';
   else if(wire.sp.value!==131072)error='stack';
  }catch(err){if(!(err instanceof WebAssembly.RuntimeError))throw err;error='trap';}
  if(error){fails++;if(first<0){first=k;reason=error;}}
 });
 return {first,reason,fails};
}
for(const r of key)assert.deepEqual(check(r.bank,r.index,r.opaque,r.opaque,'scoring/oracle'),{first:-1,reason:'',fails:0},r.opaque);
const checked=new Map(),swaps=['query,i,opaque,adapter,first_bad,reason,failed_cases'];
for(const r of decisions){
 if(r.pick==='-')continue;
 const args=[r.query,r.i,r.pick,r.adapter],name=args.join(',');
 if(!checked.has(name)){
  const result=check(...args);
  checked.set(name,result);
  swaps.push([name,result.first,result.reason,result.fails].join(','));
 }
 r.result=checked.get(name);
}
fs.writeFileSync('swaps.csv',swaps.join('\n')+'\n');
// Scoring only. Record the arguments right at the call boundary using a stub.
const frozen=read('scoring/stress-key'),logs=read("adapters").filter(r=>r.group!=="training").map(r=>({...r,plan:r.adapter})),layoutScores=new Map();
function capture(path,flip=false){
 const memory=new WebAssembly.Memory({initial:2,maximum:2});
 const bytes=Buffer.from(memory.buffer,0,65536);
 let copy;
 const api=new WebAssembly.Instance(load(path,adapters),{wire:{memory,f(p,n){if(flip)p=n;copy=Buffer.from(bytes.subarray(p,p+2048));return 0}}}).exports;
 return ({x,y,n,init},k)=>{init.copy(bytes);api.run(x,y,n,49152+(k*113)%4096);return copy};
}
const answer=new Map([...key,...frozen].map(r=>[r.opaque,r]));
function fidelity(id,plan){
 const code=id+':'+plan;
 if(!layoutScores.has(code)){
  const actual=capture('adapters/'+plan,order.get(id));
  const gold=capture('scoring/'+(id.startsWith('s')?'extra-controls':'oracle')+'/'+id);
  let bad=0;
  fixtures.forEach((f,k)=>{if(!gold(f,k).equals(actual(f,k)))bad++});
  layoutScores.set(code,bad);
 }
 return layoutScores.get(code);
}
const wireRows=['group,opaque,plan,family,wire_mismatches'];
for(const row of logs)if(row.plan!=='-'){
 const k=row.opaque+':'+row.plan;
 if(!layoutScores.has(k))wireRows.push([row.group,row.opaque,row.plan,answer.get(row.opaque).convention,fidelity(row.opaque,row.plan)].join(','));
}
fs.writeFileSync("wire.csv",wireRows.join('\n')+'\n');
const out=['trial,scope,family,method,n,top1,passed192,passed257,failed257,rejected,exact_layout,active_queries'];
for(const t of ['paired','rewrite','absent'])for(const s of ['all','cross','clang','zig'])
for(const c of ['all','unseen','va','um','vum','auv','muav','vamu'])
for(const m of methods){
 const rows=decisions.filter(r=>r.trial===t&&r.method===m&&(s==='all'||r.kind===s)&&(c==='all'||r.truth===c||c==='unseen'&&r.truth!=='va'&&r.truth!=='-'));
 if(!rows.length)continue;
 const count=fn=>rows.filter(fn).length;
 const row=[t,s,c,m,rows.length,count(r=>r.first!=='-'&&r.first===r.target),
 count(r=>r.result&&(r.result.first<0||r.result.first>=192)),count(r=>r.result?.fails===0),
 count(r=>r.result?.fails>0),count(r=>!r.result),
 count(r=>r.pick!=='-'&&r.pick===r.target&&fidelity(r.pick,r.adapter)===0),
 rows.reduce((a,r)=>a+(r.probes?r.probes.split('+').length:0),0)];
 out.push(row.join(','));
 if(c==='all'&&s==='cross')console.log(row.join(','));
}
fs.writeFileSync('summary.csv',out.join('\n')+'\n');
const roleRows=['group,opaque,record_arg,pointer_bounds,gate_bounds,x_slot,y_slot,z_slot,all_slots,unambiguous,changed_only,adapter_pass,exact_wire,alt_pass,alt_wire,branch_pass,branch_wire,transfer_pass,transfer_wire,first_error'];
const inferred=new Map(read('contracts').map(r=>[r.opaque,r]));
for(const r of logs){
 const id=r.opaque,t=inferred.get(id),control=answer.get(id);
 const bank=r.group;
 const a=builds[(builds.indexOf(control.bank)+3)%6];
 const gold=capture('scoring/'+(bank==='stress'?'extra-controls':'oracle')+'/'+id);
 const correct=[1,1,1];
 for(const n of [4,5]){
  const k=fixtures.findIndex(f=>f.n===n),f=fixtures[k],b=gold(f,k);
  const slots=t['slots'+n].split('/').map(Number);
  [f.x,f.y,49152+(k*113)%4096].forEach((v,i)=>{if(b.readUInt32LE(slots[i])!==v)correct[i]=0})
 }
 const result=check(a,control.index,id,r.plan,'adapters',bank);
 const alt=r.alternative==='-'?null:check(a,control.index,id,r.alternative,'adapters',bank);
 roleRows.push([bank,id,Number(+t.pointer===order.get(id)),Number([t.limits4,t.limits5].every(l=>l==='2048/60000/2048/60000/2048/60000')),Number(+t.min===0&&+t.max===64),...correct,Number(correct.every(Boolean)),1-Number(t.ambiguous),t.changed_only,Number(!result.fails),Number(!fidelity(id,r.plan)),alt?Number(!alt.fails):'',alt?Number(!fidelity(id,r.alternative)):'',...[r.branch,r.transfer].flatMap(p=>p==='-'?['','']:[Number(!(p===r.plan?result:check(a,control.index,id,p,'adapters',bank)).fails),Number(!fidelity(id,p))]),result.reason].join(','));
}
fs.writeFileSync('roles.csv',roleRows.join('\n')+'\n');
console.log({decisions:decisions.length,swaps:checked.size,comparisons:checked.size*fixtures.length});
