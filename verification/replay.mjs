// Independent WebAssembly replay. No expected labels or trigger values here.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {code,abi,bridges}=JSON.parse(fs.readFileSync('corpus.json'));
const load=bytes=>new WebAssembly.Module(Buffer.from(bytes,'base64'));
function instantiate(id){
  const {f,memory}=new WebAssembly.Instance(load(code[id])).exports;
  return {memory,f:abi[id].reverse?(...args)=>f(...args.reverse()):f};
}
function compare(id){
  const [a,b]=id.split('-'), q=instantiate(a),wire=instantiate(b);
  const run=new WebAssembly.Instance(load(bridges[id]),{wire}).exports.run;
  const {params,roots,edges}=abi[a];
  const src=Buffer.from(q.memory.buffer),dst=Buffer.from(wire.memory.buffer);
  return (words=[],fill=0,shift=0)=>{
    src.fill(0);
    const region=Object.values(roots).map(v=>v+shift);
    for(let i=0;i<65536;i+=4)src.writeUInt32LE(fill,i);
    const args=params.map((t,i)=>i in roots?roots[i]+shift:t==='i64'?BigInt(fill)*4294967297n:fill);
    for(const {at,to} of edges){
      src.writeUInt32LE(to+shift,at+shift);region.push(to+shift);
    }
    for(const word of words){
      const [type,i,offset,v]=word.split('/');
      if(type==='ARG'){
        if(params[i]==='i64'){
          const start=BigInt(+offset*32);
          args[i]=(args[i]&~(4294967295n<<start))|(BigInt(v)<<start);
        }else args[i]=+v;
      }else{
        assert.equal(type,'WORD');
        src.writeUInt32LE(+v,(i==='ABSOLUTE'?0:region[i])+(+offset));
      }
    }
    src.copy(dst);
    const x=q.f(...args),y=run(...args);
    const format=v=>[v].flat().map(t=>String(t)).join('/');
    if(format(x)!==format(y))return ['return',format(x),format(y)];
    if(!src.equals(dst)){
      const k=src.findIndex((v,i)=>v!==dst[i]);
      return ['byte@'+k,src[k],dst[k]];
    }
    return null;
  };
}
const runSaved=process.argv.includes('--saved');
const facts=runSaved?JSON.parse(fs.readFileSync('counterexamples.json')):
 fs.readFileSync('work/verdicts.csv','utf8').trim().split('\n').slice(1)
 .map(row=>row.split(',')).filter(r=>r[1]==='different')
 .map(([id,,,,raw])=>({id,words:raw?raw.split(' '):[]}));
const known=new Map(facts.map(f=>[f.id,f]));
const learned=new Set(),results=['pair,first_difference,original,replacement,earlier_probe'];
let saved=0;
for(const id of Object.keys(bridges)){
  const run=compare(id),fact=known.get(id);
  const hit=[...learned].find(v=>run([],v)!==null);
  if(!fact){assert.equal(hit,undefined,id);continue}
  if(hit!==undefined)saved++;
  const result=run(fact.words);
  assert.ok(result,id);
  assert.ok(run(fact.words,0,37),id+' relocated');
  results.push([id,...result,hit??''].join(','));
  for(const w of fact.words)learned.add(+w.split('/').at(-1));
}
assert.equal(results.length-1,facts.length);
if(!runSaved){
 fs.writeFileSync('counterexamples.json',JSON.stringify(facts,null,1)+'\n');
 fs.writeFileSync('work/replay.csv',results.join('\n')+'\n');
}
console.log({replayed:facts.length,relocated:facts.length,distinctWords:learned.size,earlierProbeHits:saved});
