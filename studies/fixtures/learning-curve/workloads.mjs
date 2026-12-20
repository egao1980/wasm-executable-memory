import assert from 'node:assert/strict';
const mem=(n=16)=>new WebAssembly.Memory({initial:n});
const bytes=(memory,p,n)=>Buffer.from(memory.buffer,p,n);
const asString=(api,s)=>{const b=Buffer.from(s,'utf16le'),p=api.__retain(api.__alloc(b.length,1));b.copy(bytes(api.memory,p,b.length));return p};
const abort=()=>{throw Error('unexpected host abort')};
const words=['hello','expanding knowledge','a','LEVEL 42','1234567890','a'.repeat(31),'wasm/wasm?x=42','memory 2026'];
export function exercise(id,make,work){
 const out=[];
 switch(id){
 case '01':{
  const a=make({env:{abort}});
  for(const [x,y,expected] of [['kitten','sitting',3],['test','test',0],['ab','ba',2],['','1234',4],['мир','пир',1],['a'.repeat(80),'b'.repeat(75),80],['ab','abc',1],['hello','hello!',1]]){
   const p=asString(a,x),q=asString(a,y),v=work(()=>a.levenshtein(p,q));assert.equal(v,expected);out.push(v);
   a.__release(p);a.__release(q)
  }break
 }
 case '02':{
  const memory=mem(),a=make({env:{memory}}),p=+a.__heap_base.value+32,q=p+32768;
  for(const n of [1,2,3,4,7,8,16,33,512,3072,4097]){
   const input=Buffer.from(Array.from({length:n},(_,j)=>(j*37+9)%256)),expected=input.toString('base64');
   input.copy(bytes(memory,p,n));
   const len=work(()=>a.base64_encoding_length(n));assert.equal(len,expected.length);
   work(()=>a.base64_encode(q,p,n));const encoded=bytes(memory,q,len).toString();assert.equal(encoded,expected);
   const decoded=work(()=>a.base64_decoding_length(len,q));assert.equal(decoded,n);
   work(()=>a.base64_decode(q+32768,q,len));
   assert.deepEqual(bytes(memory,q+32768,n),input);out.push(encoded);
  }break
 }
 case '03':{
  let a=make({env:{emscripten_memcpy_big(dst,src,n){new Uint8Array(a.memory.buffer).copyWithin(dst,src,src+n);return dst},emscripten_resize_heap(){return 0}},wasi_snapshot_preview1:{fd_close:abort,fd_write:abort,fd_seek:abort}});
  a.__wasm_call_ctors();
  for(const n of [4,8,12,16,25,32,64,128,256,1024]){
   const cfg=work(()=>a.kiss_fft_alloc(n,0,0,0)),p=a.malloc(n*8),q=a.malloc(n*8);
   const input=new Float32Array(a.memory.buffer,p,2*n);input.fill(0);input[2]=1;
   work(()=>a.kiss_fft(cfg,p,q));
   const z=Array.from(new Float32Array(a.memory.buffer,q,n*2));
   for(let j=0;j<n;j++){assert(Math.abs(z[2*j]-Math.cos(j*2*Math.PI/n))<1e-4);assert(Math.abs(z[2*j+1]+Math.sin(j*2*Math.PI/n))<1e-4)}
   out.push(z);[p,q,cfg].forEach(x=>a.free(x));
  }break
 }
 case '04':{
  for(const text of words){
   const memory=mem(),a=make({env:{memory,trace(){},abort},config:{DEBUG:()=>0}});
   const p=asString(a,text);a.__setArgumentsLength(1);
   const rc=work(()=>a.main(p)),size=new Uint32Array(memory.buffer)[0];
   assert.equal(rc,0);assert(size>=21&&size<=177&&size%4===1);
   const cells=Array.from(new Uint32Array(memory.buffer,4,size*size));assert(new Set(cells).size>=2);
   out.push([size,...cells]);a.__release(p);
  }break
 }
 case '05':{
  for(const s of ['# Title','**wasm**','[text](https://example.org)','1. one\n2. two','> quoted','`some code`','a & b','*привет*']){
   const a=make({a:{a:abort}});a.c();
   const input=Buffer.from(s),p=a.d(0,input.length+16),slot=p+input.length+4;
   input.copy(bytes(a.b,p,input.length));
   const len=work(()=>a.j(p,input.length,0,1,slot,0)),ptr=bytes(a.b,slot,4).readUInt32LE();
   assert(len>0&&ptr>0);const html=bytes(a.b,ptr,len).toString();assert(html.includes('<')&&html.includes('>'),html);
   out.push(html);
  }break
 }
 case '06':{
  for(const [w,h] of [[1,1],[2,1],[3,5],[8,8],[11,13],[32,32],[50,17],[60,45]]){
   const memory=mem(2),a=make({m:{m:memory}}),data=bytes(memory,0,14+5*w*h+8);
   data.write('qoif');data.writeUInt32BE(w,4);data.writeUInt32BE(h,8);data[12]=4;data[data.length-1]=1;
   const pixels=Buffer.alloc(w*h*4);
   for(let i=0;i<w*h;i++){
    const rgba=[i%256,(i*13)%256,(i*73)%256,255];
    data.set([255,...rgba],14+5*i);pixels.set(rgba,4*i);
   }
   const [x,y,c,space,ptr]=work(()=>a.d());assert.deepEqual([x,y,c,space],[w,h,4,0]);
   const v=bytes(memory,ptr,w*h*4);assert.deepEqual(v,pixels);out.push(v.toString('hex'));
  }break
 }
 case '07':{
  const a=make({wbg:{__wbindgen_error_new:abort}});
  function op(name,b){
   const ret=a.__wbindgen_add_to_stack_pointer(-16),src=a.__wbindgen_malloc(b.length);
   b.copy(bytes(a.memory,src,b.length));work(()=>a[name](ret,src,b.length));
   const [ptr,n]=new Uint32Array(a.memory.buffer,ret,2);const result=Buffer.from(bytes(a.memory,ptr,n));
   a.__wbindgen_free(ptr,n);a.__wbindgen_add_to_stack_pointer(16);return result;
  }
  for(const s of words){
   const input=Buffer.from(s.repeat(150)),encoded=op('compress_raw',input);
   assert.deepEqual(op('decompress_raw',encoded),input);out.push(encoded.toString('hex'));
  }break
 }
 case '08':{
  let result;
  const a=make({'./wasm_diff.js':{__wbindgen_json_parse(p,n){result=JSON.parse(bytes(a.memory,p,n).toString());return 100}}});
  function put(s){const b=Buffer.from(s),p=a.__wbindgen_malloc(b.length);b.copy(bytes(a.memory,p,b.length));return [p,b.length]}
  for(const [l,r] of [['one','two'],['a b c','a z c'],['alpha\nbeta','alpha\ngamma'],['мир','привет'],['same','same'],['','x'],['abc'.repeat(120),'abcd'.repeat(120)],['foo bar','foo']]){
   result=undefined;const args=[...put(l),...put(r)];work(()=>a.diff_text(...args));assert.notEqual(result,undefined);
   out.push(JSON.stringify(result))
  }break
 }
 case '09':{
  let image,painted=false;
  const a=make({'./mandelbrot_wasm':{
    __wbindgen_object_drop_ref(){},__wbindgen_throw:abort,__wbindgen_rethrow:abort,
    __widl_f_new_with_u8_clamped_array_and_sh_ImageData(p,n,w,h){image=Buffer.from(bytes(a.memory,p,n));return 101},
    __widl_f_put_image_data_CanvasRenderingContext2D(){painted=true}
  }});
  for(const w of [8,12,16,32,48,64,96,128]){
   painted=false;image=null;const h=w/2;
   work(()=>a.draw(100,w,h,-0.5,0));assert(painted);assert.equal(image.length,w*h*4);assert(new Set(image).size>1);
   out.push(image.toString('hex'));
  }break
 }
 case '10':{
  const a=make(),p=a.getArrayOffset();
  for(const n of [2,3,5,9,32,48,99,128]){
   const arr=new Int32Array(a.memory.buffer,p,n);
   const values=Array.from({length:n},(_,j)=>(j*39+13)%101-50);arr.set(values);
   work(()=>a.bubbleSort(n,1));const got=Array.from(arr);
   assert.deepEqual(got,values.sort((a,b)=>a-b));out.push(got)
  }break
 }
 case '11':{
  const a=make({'./wasm_math_bg.js':{__wbg_alert_fb2d00fa3f0bb862:abort,__wbindgen_init_externref_table(){}}});
  a.__wbindgen_start();let result=1;
  for(let i=0;i<=12;i++){if(i)result*=i;const v=work(()=>a.factorial(i));assert.equal(v,result);out.push(v)}break
 }
 case '12':{
  const memory=mem(64);
  const env={memory,__indirect_function_table:new WebAssembly.Table({initial:64,element:'anyfunc'}),__stack_pointer:new WebAssembly.Global({value:'i32',mutable:true},2097152),__memory_base:1024,__table_base:1};
  for(const name of ['ceil','floor','sqrt','acos','asin','atan2','atan','tan','cos','sin'])env['js_'+name]=Math[name];
  const a=make({env});a.__wasm_apply_data_relocs();
  const p=2200000;
  for(const [lat,lon] of [[0,0],[37.7,-122.4],[55.75,37.62],[-33.8,151.2]]){
   for(const level of [0,2,5,9,12,15]){
    const rc=work(()=>a.bind__latLngToCell(lat*Math.PI/180,lon*Math.PI/180,level,p));assert.equal(rc,0);
    const pair=Array.from(new Uint32Array(memory.buffer,p,2));assert.equal(work(()=>a.bind__isValidCell(...pair)),1);assert.equal(work(()=>a.bind__getResolution(...pair)),level);
    assert.equal(work(()=>a.bind__cellToLatLng(...pair,p+16)),0);const pos=Array.from(new Float64Array(memory.buffer,p+16,2));assert(pos.every(Number.isFinite));out.push([...pair,...pos])
   }
  }break
 }
 default:throw Error(id);
 }
 return out
}
