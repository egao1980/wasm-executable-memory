import './check-cells.mjs';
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
const key=read('scoring/key');
const order=new Map(read('scoring/permutations').map(r=>[r.opaque,+r.flip]));
const refs=Object.fromEntries(builds.map(b=>[b,instance('build/'+b+'.wasm')]));
const modules=new Map(),adapters=new Map();
const load=(path,map)=>{
 if(!map.has(path))map.set(path,new WebAssembly.Module(fs.readFileSync(path+'.wasm')));
 return map.get(path);
};
function check(a,i,label,tag,dir='compiled',bank='bank'){
 const ref=refs[a],wire=new WebAssembly.Instance(load(bank+'/'+label,modules)).exports;
 const binding=dir==='compiled'&&order.get(label)?{memory:wire.memory,f:(a,b)=>wire.f(b,a)}:wire;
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

const {examples,found}=JSON.parse(fs.readFileSync('bindings.json'));
const swaps=['scope,trial,query,number,bank,selected,rank_correct,verified,failure'];
const tallies={};
for(const q of examples)for(const b of builds){
 if(q.build===b)continue;
 const scope=q.build.startsWith('zig')!==b.startsWith('zig')?'cross':'same';
 const group=key.filter(r=>r.bank===b);
 for(const trial of ['paired','absent',...(q.query<24?['rewrite']:[])]){
   const pool=group.filter(r=>trial==='rewrite'?+r.index>=24:+r.index<60&&(trial==='paired'||+r.index!==q.query));
   const candidates=pool.flatMap(r=>found[r.opaque].filter(m=>m.tag&&m.pattern===q.pattern).map(m=>[r,m.tag]));
   const [r,tag]=candidates.length===1?candidates[0]:[];
   const correct=trial==='absent'?!r:!!r&&+r.index===q.query+(trial==='rewrite'?60:0);
   const error=r?check(q.build,q.query,r.opaque,tag).reason:'declined';
   const verified=trial==='absent'?!r:!!r&&!error;
   swaps.push([scope,trial,q.build,q.query,b,r?.opaque??'-',+correct,+verified,error].join(','));
   const stat=tallies[scope+'-'+trial]??={trials:0,correct:0,passed:0,wrong:0,declined:0};
   stat.trials++;stat.correct+=+correct;stat.passed+=+verified;stat.wrong+=+(r!==undefined&&!verified);stat.declined+=+!r;
 }
}
const stress=['opaque,family,first_bad,reason,failures'];
for(const r of read('scoring/stress-key')){
 const m=found[r.opaque];
 const result=m.length===1&&m[0].tag?check(r.bank,r.index,r.opaque,m[0].tag,'compiled','stress'):{first:0,reason:'declined',fails:257};
 stress.push([r.opaque,r.convention,result.first,result.reason,result.fails].join(','));
}
fs.writeFileSync('substitutions.csv',swaps.join('\n')+'\n');
fs.writeFileSync('stress.csv',stress.join('\n')+'\n');
fs.writeFileSync('scores.json',JSON.stringify(tallies,null,2)+'\n');
console.log(tallies,'stress failures',stress.slice(1).filter(r=>!r.endsWith(',-1,,0')).length);
