// Separate post-hoc paths. No primary outputs are modified.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const tests={},read=n=>readFileSync(n),mem=n=>new WebAssembly.Memory({initial:n}),buf=(m,p,n)=>Buffer.from(m.buffer,p,n);
function exercise(id,make,work){
 const out=[];
 if(id==='06'){
   for(const [op,expected] of [[[0x6a],[0,0,0,255]],[[0xa0,0x88],[0,0,0,255]],[[0],[0,0,0,0]]]){
    const memory=mem(1),a=make({m:{m:memory}}),b=buf(memory,0,14+op.length+8);
    b.write('qoif');b.writeUInt32BE(1,4);b.writeUInt32BE(1,8);b[12]=4;b.set(op,14);b[b.length-1]=1;
    const [w,h,c,s,p]=work(()=>a.d());assert.deepEqual([w,h,c,s],[1,1,4,0]);
    const pixel=[...buf(memory,p,4)];assert.deepEqual(pixel,expected);out.push(pixel)
   }
 }
 if(id==='08'){
   let diff;const a=make({'./wasm_diff.js':{__wbindgen_json_parse(p,n){diff=JSON.parse(buf(a.memory,p,n).toString());return 100}}});
   const put=s=>{const b=Buffer.from(s),p=a.__wbindgen_malloc(b.length);b.copy(buf(a.memory,p,b.length));return [p,b.length]};
   for(const n of [10,120,1024]){
     const l=Array.from({length:n},(_,i)=>'word '+i+'\n'),r=l.map((s,i)=>i%13?s:'changed\n');
     const args=[...put(l.join('')),...put(r.join(''))];diff=null;work(()=>a.diff_text(...args));assert(diff);out.push(JSON.stringify(diff))
   }
 }
 if(id==='09'){
   let data;
   const fail=()=>{throw Error('unexpected host call')};
   const a=make({'./mandelbrot_wasm':{__wbindgen_object_drop_ref(){},__wbindgen_throw:fail,__wbindgen_rethrow:fail,
    __widl_f_new_with_u8_clamped_array_and_sh_ImageData(p,n){data=Buffer.from(buf(a.memory,p,n));return 101},
    __widl_f_put_image_data_CanvasRenderingContext2D(){}}});
   for(const w of [257,419,768]){
     data=null;work(()=>a.draw(100,w,240,0,0));assert.equal(data.length,w*240*4);out.push(data)
   }
 }
 if(id==='12'){
   const memory=mem(64),env={memory,__indirect_function_table:new WebAssembly.Table({initial:64,element:'anyfunc'}),__stack_pointer:new WebAssembly.Global({value:'i32',mutable:true},2097152),__memory_base:1024,__table_base:1};
   for(const n of ['ceil','floor','sqrt','acos','asin','atan2','atan','tan','cos','sin'])env['js_'+n]=Math[n];
   const a=make({env});a.__wasm_apply_data_relocs();
   for(let i=0;i<16;i++){
    const p=2200000,q=p+128;
    assert.equal(a.bind__latLngToCell(.65,-2.13,i,p),0);
    const expected=buf(memory,p,8).readBigUInt64LE().toString(16);
    buf(memory,q,32).fill(0);
    const count=work(()=>a.bind__h3IndexArrayToStrings(p,1,q));
    const actual=buf(memory,q+1,buf(memory,q,1)[0]).toString('ascii');
    assert.equal(count,1);assert.equal(actual,expected);out.push(actual)
   }
 }
 return out
}
for(const id of ['06','08','09','12']){
 let ref;
 tests[id]={};
 for(const tag of ['original','fixed',...id==='12'?Array.from({length:9},(_,i)=>'p'+(i+1)):[],'growing']){
   const original=tag==='original',rows=original?[]:read(id+'/'+tag+'.tsv').toString().trim().split('\n').slice(1).map(l=>l.split('\t'));
   const helpers=Object.fromEntries([...new Set(rows.map(r=>r[3]))].map(k=>[k,new WebAssembly.Instance(new WebAssembly.Module(read('bank/'+k+'.wasm'))).exports]));
   const counters=new Map();let running=false;
   for(const name of original?[tag]:[tag,tag+'-hits']){
     const mod=new WebAssembly.Module(read(id+'/'+name+'.wasm'));
     const result=exercise(id,host=>new WebAssembly.Instance(mod,{...helpers,...host,test:{hit(k){if(running)counters.set(k,(counters.get(k)||0)+1)}}}).exports,fn=>{running=true;try{return fn()}finally{running=false}});
     if(original){ref=result;tests[id].cases=ref.length}else assert.deepEqual(result,ref);
   }
   if(!original){
    const newHits=[...counters].filter(([k])=>/^s\d\d$/.test(rows[k-1][3]));
    tests[id][tag]={sites:counters.size,newSites:newHits.length,newCalls:newHits.reduce((a,r)=>a+r[1],0),providers:[...new Set(newHits.map(([k])=>rows[k-1][3]+'.'+rows[k-1][4]))]};
   }
 }
 console.log(id,tests[id].cases,tests[id].fixed,tests[id].growing)
}
writeFileSync('followup.json',JSON.stringify(tests,null,2)+'\n');
