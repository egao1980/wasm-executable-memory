import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const file=n=>readFileSync(new URL(n+'.wasm',import.meta.url));
const modules={};
function load(n,imports={}){
 const m=modules[n]??=new WebAssembly.Module(file(n));
 for(const d of WebAssembly.Module.imports(m)){
  if(d.module==='fragments'||d.module==='test')continue;
  assert.equal(d.kind,'function');
  (imports[d.module]??={})[d.name]=()=>{throw Error(d.name)};
 }
 return new WebAssembly.Instance(m,imports).exports;
}
const F=load('fragments'), E=load('expressions');
const counts={resize:{},photon:{}};
const hits={resize:{},photon:{}};
function pair(n,covered=true){
 const fragments=Object.fromEntries(Object.entries(F).map(([k,f])=>[k,(...a)=>{
  counts[n][k]=(counts[n][k]||0)+1;return f(...a)
 }]));
 const test={hit:id=>hits[n][id]=(hits[n][id]||0)+1};
 return [load(n+'-reference'),load(n+(covered?'-coverage':'-outlined'),{fragments,test})];
}
for(const [original,n,p,start,end] of [['squoosh_resize_bg','resize',0xe4,0x141,0x154],['blind','photon',0x127a,0x1f72,0x1fa2]]){
 const a=file(original),b=file(n+'-reference');
 assert.deepEqual(a.subarray(0,p),b.subarray(0,p));assert.deepEqual(a.subarray(start),b.subarray(end));
}
let state=456;
const rnd=()=>state=(Math.imul(1664525,state)+1013904223)>>>0;
const buf=new DataView(new ArrayBuffer(8));
const number=()=>{buf.setUint32(0,rnd());buf.setUint32(4,rnd());return buf.getFloat64(0)};
const cases=[[18,2862],[25,1820],[45,1830],[102,1859],[165,3332],[167,3334],[224,224],[250,250]];
for(const [k,name] of Object.keys(F).entries()){
 const [a,b]=cases[k];
 for(let i=0;i<65536;i++){
  const x=i<256?i-128:rnd()|0, y=i%64;
  const args=k===1?[x,y]:k===4||k===5?[x,number()]:k<4?[x]:[number()];
  const value=F[name](...args);
  assert.equal(value,E['f'+a](...args));assert.equal(value,E['f'+b](...args));
 }
}
console.log('All 8 extracted functions matched both expression bodies in 65,536 cases each.');
for(const n of ['resize','photon']){
 const [a,b]=pair(n);
 for(let i=0;i<8192;i++){
  const x=(i-4096)/123;
  for(const id of n==='resize'?[4,19]:[309,310,359,222]){
   const args=id===222?[Math.abs(x)+.01,.4]:id===19?[i/8192]:[x];
   assert.equal(a['test_'+id](...args),b['test_'+id](...args));
  }
 }
 const sizes=Array.from({length:120},(_,i)=>300+i*39);
 const run=m=>{
  const blocks=sizes.map(s=>m.__wbindgen_malloc(s,8));
  for(let i=0;i<sizes.length;i+=2)m.__wbindgen_free(blocks[i],sizes[i],8);
  const more=sizes.map(s=>m.__wbindgen_malloc(s-20,8));
  m.memory.grow(1);
  const large=m.__wbindgen_malloc(512*1024,8);
  assert.ok(large>0);
  return blocks.concat(more,[large]);
 };
 assert.deepEqual(run(a),run(b));
 assert.deepEqual(new Uint8Array(a.memory.buffer),new Uint8Array(b.memory.buffer));
}
console.log('49,152 parent evaluations agreed. Allocation addresses and memory agree.');
const copy=(m,p,len)=>new Uint8Array(m.memory.buffer,p,len).slice();
function put(m,px){
 const p=m.__wbindgen_malloc(px.length,1);new Uint8Array(m.memory.buffer,p,px.length).set(px);return p;
}
function resize(m,px,w,h,u,v,mode){
 const ret=m.__wbindgen_add_to_stack_pointer(-16),p=put(m,px);
 m.resize(ret,p,px.length,w,h,u,v,mode,0,0);
 const [dst,len]=new Uint32Array(m.memory.buffer,ret,2);
 assert.equal(len,u*v*4);return copy(m,dst,len);
}
function photon(m,px,w,h,u,v,mode){
 const p=put(m,px),img=m.photonimage_new(p,px.length,w,h);
 let out=img;
 if(mode<5)out=m.resize(img,u,v,mode+1);
 else if(mode===5)m.oil(img,2,10);
 else if(mode===6)m.selective_color_convert(img,m.rgb_new(140,40,20),m.rgb_new(5,155,0),.4);
 else if(mode===7)m.sharpen(img);
 else if(mode===11){
  // Small, uncompressed 2 x 2 Radiance RGBE input, four colored pixels.
  const hdr=Buffer.concat([Buffer.from('#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 2 +X 2\n'),
    Buffer.from([255,0,0,128, 0,255,0,128, 0,0,255,128, 255,255,255,128])]);
  out=m.photonimage_new_from_byteslice(put(m,hdr),hdr.length);
 }
 else {
  const [addr,size]=m[['photonimage_get_bytes_webp','photonimage_get_bytes_jpeg','photonimage_get_bytes'][mode-8]](img,88);
  out=m.photonimage_new_from_byteslice(addr,size);
 }
 const [dst,len]=m.photonimage_get_raw_pixels(out);
 assert.equal(len,mode<5?u*v*4:w*h*4);return copy(m,dst,len);
}
let total=0,pixels=0;
for(const [w,h,u,v] of [[15,13,7,6],[9,11,19,17],[37,26,24,39]]){
 const px=Uint8Array.from({length:w*h*4},(_,i)=>i%4===3?255:rnd()>>>24);
 for(const n of ['resize','photon'])for(let mode=0;mode<(n==='resize'?4:11);mode++){
  const [a,b]=pair(n),[,clean]=pair(n,false);
  const doIt=n==='resize'?resize:photon;
  const expected=doIt(a,px,w,h,u,v,mode),actual=doIt(b,px,w,h,u,v,mode);
  assert.deepEqual(actual,expected);assert.deepEqual(doIt(clean,px,w,h,u,v,mode),expected);
  total++;pixels+=actual.length/4;
 }
}
{
 const [a,b]=pair('photon'),[,clean]=pair('photon',false);
 const decode=m=>photon(m,new Uint8Array(16),2,2,2,2,11);
 const expected=decode(a);
 assert.deepEqual(decode(b),expected);assert.deepEqual(decode(clean),expected);
 console.log('Radiance RGBE decoder',Array.from(expected));total++;pixels+=4;
}
console.log(total,'image comparisons passed,',pixels,'output pixels');
console.log('Per-site counts in instrumented runs',hits);
for(const n of ['resize','photon'])for(const name of Object.keys(F))assert.ok(counts[n][name]>0);
const sites=readFileSync(new URL('sites.tsv',import.meta.url),'utf8').trim().split('\n').slice(1);
assert.equal(sites.length,27);
for(const line of sites){
 const [n,id]=line.split('\t');assert.ok(hits[n][id]>0,line);
}
console.log('27/27 replacement sites reached.');
if(process.argv.includes('--save'))writeFileSync(new URL('coverage.json',import.meta.url),JSON.stringify(hits,null,2));
