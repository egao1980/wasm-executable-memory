import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {createHash} from 'node:crypto'
const read = name => readFileSync(new URL(name + '.wasm',import.meta.url))
const load = (name,imports={}) => new WebAssembly.Instance(new WebAssembly.Module(read(name)),imports).exports
const sha = name => createHash('sha256').update(read(name)).digest('hex')
for (const name of ['convert','gray']) assert.deepEqual(read(name),read(name+'-repeat'))
let seed=0x91914
function random(n) {
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed%n
}
function ref(a,b,c,planes) {
  const y=(r,g,b)=>16+Math.floor((16839*r+33059*g+6420*b+32768)/65536)
  return planes===1 ? [y(c,b,a)] : [
    y(a,b,c),
    128+Math.floor((28800*c-19081*b-9719*a+32768)/65536),
    128+Math.floor((28800*a-24116*b-4684*c+32768)/65536)]
}
function bounds(name,planes) {
  const memory=new WebAssembly.Memory({initial:1})
  const {run}=load(name,{env:{memory}})
  let accepted=0, rejected=0
  for(const pages of [1,3]) {
    if(pages>1) memory.grow(2)
    const m=new Uint8Array(memory.buffer), L=m.length
    for(let i=0;i<L;i++) m[i]=random(0x1000000)>>>16
    const cases=[[0,0,0],[L,L,0],[L+1,0,0],[0,L+1,0],[L-3,0,1],[L-2,0,1],
       [0,L-planes,1],[0,L-planes+1,1],[7,7,1],[1,3,1],[3,0,1],[0,3,1],
       [0,1,0xffffffff],[-2,0,2],[0,-1,2],[0,0,0x55555556],[0,0,0x80000000]]
    for(let i=0;i<320;i++){
      const n=1+random(Math.floor(L/(3+planes)))
      const gap=L-n*(3+planes), x=random(gap+1)
      cases.push([[x,x+n*3,n],[x+n*planes,x,n],[x,x+n*3-1,n],
                  [random(L),random(L),n],[random(L),random(L),random(2**32)]][i%5])
    }
    for(const args of cases) {
      const [s,d,n]=args.map(x=>x>>>0)
      const valid=s+3*n<=L && d+planes*n<=L && (s+3*n<=d || d+planes*n<=s)
      const expected=m.slice()
      if (valid) {
        accepted++
        for(let i=0;i<n;i++){
          const p=s+3*i, answer=ref(m[p],m[p+1],m[p+2],planes)
          for(let k=0;k<planes;k++) expected[d+n*k+i]=answer[k]
        }
      } else rejected++
      assert.equal(run(s,d,n),+valid,JSON.stringify(args))
      assert.deepEqual(m,expected,'whole memory '+args.join(','))
    }
  }
  return {accepted,rejected}
}
function verify(name,specName,planes){
  const memory=new WebAssembly.Memory({initial:3+planes})
  const env={memory}, spec=load(specName), app=load(name,{env})
  const {check}=load('test-'+specName,{env,app,spec})
  const result=check()
  if(name==='wrong-order'){
    assert.ok(result>=0)
    const rgb=[result>>>16,(result>>>8)&255,result&255]
    const data=new Uint8Array(memory.buffer)
    const actual=rgb.map((_,k)=>data[(3+k)*65536+(result&65535)])
    const wanted=spec.map3_planar_v1(...rgb)
    assert.notDeepEqual(actual,wanted)
    console.log({name,firstMismatch:rgb,actual,wanted})
  } else {
    assert.equal(result,-1,'first mismatch '+result)
    console.log({name,sha256:sha(name),pixels:2**24,...bounds(name,planes)})
  }
}
for (const name of ['convert','alternate','wrong-order']) verify(name,'rgb',3)
verify('gray','bgr-gray',1)
console.log('Both repeat builds match. All checks passed.')
