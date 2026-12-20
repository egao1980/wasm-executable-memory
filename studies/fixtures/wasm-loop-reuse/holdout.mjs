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
const classes=new Map(), rows=['build,index,class'];
let calls=0;
for(const b of builds){
 const orig=instance('build/'+b+'.wasm');
 const a=Buffer.from(orig.memory.buffer,0,65536);
 for(let i=0;i<84;i++){
  const app=instance('providers/'+b+'-'+id(i)+'.wasm');
  const d=Buffer.from(app.memory.buffer,0,65536);
  const results=[];
  for(const {n,x,y,init} of fixtures){
    init.copy(a);init.copy(d);
    const expected=orig[id(i)](x,y,n);
    const [got,byte]=app.run(x,y,n);
    assert.equal(got,expected);assert.equal(byte,a[y]);
    assert.equal(app.sp.value,131072);
    // wasm-ld uses the top of page zero for its stack. The transplanted
    // application has a separate stack on page one. Check all its guard bytes.
    const end=orig.__stack_pointer ? 65536-1024 : 65536;
    if (orig.__stack_pointer) assert.equal(orig.__stack_pointer.value,65536);
    assert.ok(d.subarray(0,end).equals(a.subarray(0,end)));
    assert.ok(init.subarray(0,y).equals(d.subarray(0,y)));
    assert.ok(init.subarray(y+512).equals(d.subarray(y+512)));
    results.push(got+'|'+d.toString('base64',y,y+512));
    calls++;
  }
  const key=results.join(';');
  if(!classes.has(key)) classes.set(key,classes.size);
  rows.push([b,i,classes.get(key)].join(','));
 }
}
fs.writeFileSync('holdout.csv',rows.join('\n')+'\n');
console.log({applications:rows.length-1, comparisons:calls, distinct:classes.size});
// Materialize each distinct screened substitution. No identity tests choose donors.
const picks=new Map();
for(const line of fs.readFileSync('retrieval.csv','utf8').trim().split('\n').slice(1)){
 const fields=line.split(','), [, ,a,b,i]=fields;
 for (const j of [fields[11],fields[13]])if(j!=='-1') picks.set([a,i,b,j].join(','),[a,i,b,j]);
}
const outputs=['query,i,bank,donor,pass,first_mismatch'];
const originals=new Map();
let swaps=0, bad=0;
for (const [key,[a,i,b,j]] of picks) {
 if(!originals.has(a)) originals.set(a,instance('build/'+a+'.wasm'));
 const orig=originals.get(a),app=instance('providers/'+b+'-'+id(j)+'.wasm');
 const ref=Buffer.from(orig.memory.buffer,0,65536), dst=Buffer.from(app.memory.buffer,0,65536);
 let fail=-1;
 for (let k=0;k<fixtures.length;k++) {
   const {x,y,n,init}=fixtures[k];
   init.copy(ref);init.copy(dst);
   const expected=orig[id(i)](x,y,n);
   const [got,byte]=app.run(x,y,n);
   if (got!==expected||byte!==ref[y]||!ref.subarray(y,y+512).equals(dst.subarray(y,y+512))
       ||!dst.subarray(0,y).equals(init.subarray(0,y))||!dst.subarray(y+512).equals(init.subarray(y+512))||
       app.sp.value!==131072) {if(fail<0) fail=k;}
   swaps++;
 }
 if(fail>=0)bad++;
 outputs.push(key+','+Number(fail<0)+','+fail);
}
fs.writeFileSync('swaps.csv',outputs.join('\n')+'\n');
console.log({distinctSwaps:picks.size,failedSwaps:bad,swapComparisons:swaps});
