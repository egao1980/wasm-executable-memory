import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const memory=new WebAssembly.Memory({initial:1});
const data=new Uint8Array(memory.buffer),expected=data.slice();
const get=n=>new WebAssembly.Instance(new WebAssembly.Module(readFileSync('catalogs/'+n+'.wasm')),{env:{memory}}).exports;
const E=get('E'),D=get('D'),S=get('s01');
let copies=0,tails=0,comparisons=0;
for(let n=0;n<=128;n++)for(let a=0;a<8;a++)for(let b=0;b<8;b++){
 const src=128+a,dst=1024+b;
 data.fill(197);for(let i=0;i<n;i++)data[src+i]=(i*31+n+a+b+1)&255;
 expected.set(data);expected.copyWithin(dst,src,src+n);
 const values=E.p0(n,dst,0,0,0,src,0,0,0,0);
 assert.equal(values[0],dst);
 assert.deepEqual(data,expected);
 copies++;
 data.fill(197,dst,dst+n);
 const [left,dp,sp]=S.p268(n,dst,src);
 const done=n-n%8;
 assert.deepEqual([left,dp,sp],[n%8,dst+done,src+done]);
 const [,end,,endSrc,remaining]=S.p101(left,dp,0,sp,0);
 assert.deepEqual([end,endSrc,remaining],[dst+n,src+n,0]);assert.deepEqual(data,expected);
 tails++;
 for(const pos of [-1,0,Math.floor(n/2),n-1]){
  if(pos>=0&&pos<n)data[dst+pos]^=255;
  const output=D.p2(n,src,0,dst,0,0);
  const want=pos<0||pos>=n?0:data[src+pos]-data[dst+pos];
  assert.equal(output[0],want);
  if(pos>=0&&pos<n)data[dst+pos]^=255;
  comparisons++;
 }
 assert.deepEqual(data,expected);
}
console.log({copies,tails,comparisons});
