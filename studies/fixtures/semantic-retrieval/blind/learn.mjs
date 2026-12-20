// Inputs are anonymous (packed coordinate, output) pairs. No application identifiers.
import fs from 'node:fs'
const load=f=>JSON.parse(fs.readFileSync(f+'.json'))
const {queries,anchors}=load('set')
const dense=process.argv.includes('--dense')
const masks=[0,1,2,4,8,16,30,29,27,23,15,31]
const library=process.argv.includes('--plain')?{}:new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync('lib.wasm'))).exports
const records=process.argv.includes('--plain')?[]:fs.readFileSync('lib.csv','utf8').trim().split('\n').slice(1).map(line=>{
 const [id,,arity,mask]=line.split(',')
 return {id,n:+arity,m:+mask,f:library[id]}
})
const ops={add:(a,b)=>a+b|0,sub:(a,b)=>a-b|0,mul:Math.imul,min:(a,b)=>Math.min(a,b),max:(a,b)=>Math.max(a,b),and:(a,b)=>a&b,or:(a,b)=>a|b,xor:(a,b)=>a^b,shl:(a,b)=>a<<b,shr:(a,b)=>a>>>b|0,sar:(a,b)=>a>>b,lt:(a,b)=>+(a<b),gt:(a,b)=>+(a>b),eq:(a,b)=>+(a===b)}
ops.if=(c,a,b)=>c?a:b
ops.abs=a=>Math.abs(a)|0
const ar=Array.isArray, range=n=>Array.from({length:n},(_,i)=>i), byte=range(256)
const cost=e=>ar(e)?1+e.slice(1).reduce((n,x)=>n+cost(x),0):0
const sexp=e=>ar(e)?'('+(e[0][0]==='d'?':invoke "'+e[0]+'"':':'+e[0])+' '+e.slice(1).map(sexp).join(' ')+')':typeof e==='number'?String(e):':'+e
function emit(e){
 if(!ar(e))return e==='x'?p=>p>>>8:e==='y'?p=>p&255:()=>e
 const fn=ops[e[0]]||library[e[0]], [a,b,c]=e.slice(1).map(emit)
 return c?p=>fn(a(p),b(p),c(p)):b?p=>fn(a(p),b(p)):p=>fn(a(p))
}
const add=(a,b)=>a===0?b:b===0?a:['add',a,b]
const sub=(a,b)=>b===0?a:['sub',a,b]
const mul=(a,b)=>b===0?0:b===1?a:b===-1?sub(0,a):['mul',a,b]
const shift=(a,k)=>k===0?a:k>0?['shl',a,k]:['shr',a,-k]
const choose=arr=>arr.filter(x=>x!=null).sort((a,b)=>cost(a)-cost(b))[0]
function segments(v,u,rec=x=>x){
 let a=rec(v.at(-1)),n=0
 for(let i=v.length-1;i>0;i--)if(v[i]!==v[i-1]){
   if(++n>6)return
   a=['if',['lt',u,i],rec(v[i-1]),a]
 }
 return a
}
// Scalar subgoals. At most six jumps, four slope breaks, or four bit groups.
function curve(v,u){
 if(v.every(x=>x===v[0]))return v[0]
 const fits=[segments(v,u)]
 for(let k=0;k<=8;k++)if(v.every((x,i)=>x===(i>>k)))return shift(u,-k)
 const residual=v.map((x,i)=>x-i),bias=segments(residual,u)
 if(bias!=null)fits.push(add(u,bias))
 const slopes=v.slice(1).map((x,i)=>x-v[i])
 const breaks=slopes.map((d,i)=>i&&d!==slopes[i-1]?i:0).filter(Boolean)
 if(breaks.length<=4){
   let a=add(v[0],mul(u,slopes[0]))
   for(const i of breaks)a=add(a,mul(['max',0,sub(u,i)],slopes[i]-slopes[i-1]))
   fits.push(a)
   if(breaks.length===1&&slopes[0]===-1&&slopes.at(-1)===1)
     fits.push(add(v[breaks[0]],['abs',sub(u,breaks[0])]))
   if(slopes.every(x=>x===0||x===1)){
     const i=slopes.indexOf(1),j=slopes.lastIndexOf(1)+1
     if(i>=0&&slopes.slice(i,j).every(x=>x===1)){
       let f=add(u,v[0]-i)
       if(i)f=['max',v[0],f]
       if(j<v.length-1)f=['min',v.at(-1),f]
       fits.push(f)
     }
   }
 }
 if(v.length===256&&v[0]===0){
   const groups=new Map()
   for(let bit=0;bit<8;bit++){
     const w=v[1<<bit]
     if(w===0)continue
     const k=Math.log2(w)-bit
     if(!Number.isInteger(k)){groups.clear();break}
     groups.set(k,(groups.get(k)||0)|(1<<bit))
   }
   if(groups.size&&groups.size<=4){
     const parts=[...groups].map(([k,m])=>shift(m===255?u:['and',u,m],k))
     const f=parts.reduce((a,b)=>['or',a,b])
     const evalPart=i=>[...groups].reduce((a,[k,m])=>a|(k<0?(i&m)>>>-k:(i&m)<<k),0)
     if(v.every((x,i)=>x===evalPart(i)))fits.push(f)
   }
 }
 return choose(fits)
}
function propose(pairs){
 const data=new Map(pairs), proposals=new Map()
 function offer(kind,e){
   if(e==null||cost(e)>32||proposals.has(sexp(e)))return
   const f=emit(e)
   for(const [p,v] of pairs)if(f(p)!==v)return
   proposals.set(sexp(e),{kind,e})
 }
 const X='x',Y='y'
 const at=(i,j)=>data.get(256*i+j)
 const lo=pairs.reduce((a,[,x])=>Math.min(a,x),Infinity)
 const hi=pairs.reduce((a,[,x])=>Math.max(a,x),-Infinity)
 // Estimate clipped affine responses from interior discrete gradients.
 const interior=v=>lo<v&&v<hi
 for(const [p,v] of pairs){
   if(!interior(v)||(p&255)===255||p>=65280)continue
   const a=data.get(p+256),b=data.get(p+1)
   if(!interior(a)||!interior(b))continue
   const dx=a-v,dy=b-v,c=v-dx*(p>>>8)-dy*(p&255)
   const affine=add(add(mul(X,dx),mul(Y,dy)),c)
   offer('affine',affine)
   offer('clipped affine',['min',hi,['max',lo,affine]])
   break
 }
 // Project onto a single statistic, then fit the scalar output.
 for(const z of [X,Y,sub(X,Y),sub(Y,X),add(X,Y),['xor',X,Y],['abs',sub(X,Y)],['min',X,Y],['max',X,Y]]){
   const g=emit(z),indexed=new Map()
   if(!pairs.every(([p,v])=>{const i=g(p);if(indexed.has(i))return indexed.get(i)===v;indexed.set(i,v);return true}))continue
   const start=Math.min(...indexed.keys())
   if(Math.max(...indexed.keys())-start+1===indexed.size)
     offer('projection',curve(range(indexed.size).map(i=>indexed.get(i+start)),sub(z,start)))
 }
 // Infer a representative for each observed equality class.
 if(lo===0&&hi===1&&byte.every(i=>at(i,i)===1)){
   const parent=byte.slice()
   function root(i){while(parent[i]!==i)i=parent[i];return i}
   for(const [p,v] of pairs)if(v===1){
     const a=root(p>>>8),b=root(p&255)
     parent[Math.max(a,b)]=Math.min(a,b)
   }
   const canon=byte.map(root),x=curve(canon,X),y=curve(canon,Y)
   if(x!=null&&y!=null)offer('equivalence',['eq',x,y])
 }
 // Identity, additive, extremal and bitwise sections in both orientations.
 for(const swap of [false,true]){
   const [x,y]=swap?[Y,X]:[X,Y],val=swap?(i,j)=>at(j,i):at
   const row=i=>byte.map(j=>val(i,j)),col=j=>byte.map(i=>val(i,j))
   const a=col(0),b=row(0),b0=b[0]
   const ca=curve(a,x),cb=curve(b,y)
   if(ca!=null&&cb!=null){
     offer('additive',sub(add(ca,cb),b0))
     if(!b0)for(const op of ['or','xor'])offer('bitwise',[op,ca,cb])
   }
   const rows=byte.map(i=>anchors.map(j=>val(i,j))),cols=byte.map(j=>anchors.map(i=>val(i,j)))
   for(const op of ['min','max']){
     const g=op==='min'?Math.max:Math.min
     const f=curve(rows.map(v=>g(...v)),x),h=curve(cols.map(v=>g(...v)),y)
   if(f!=null&&h!=null)offer('envelope',[op,f,h])
     // A clipped section can be represented by a cheaper unclipped ramp
     // if the opposite argument always enforces the same bound.
     const ramps=range(9).map(k=>shift(x,-k))
     if(h!=null)for(const r of ramps)offer('envelope',[op,r,h])
   }
   // Compact row partitions conditioned on a second coordinate.
   const types=rows.map(r=>r.join(',')),labels=[...new Set(types)]
   if(labels.length<=5){
     const forms=labels.map(l=>{
       const ix=types.indexOf(l),r=rows[ix]
       const i=anchors.find(i=>types[i]===l)
       if(i!=null)return curve(row(i),y)
       return r.every(v=>v===r[0])?r[0]:undefined
     })
     if(forms.every(e=>e!=null))offer('partition',segments(types,x,l=>forms[labels.indexOf(l)]))
   }
   // Clipped translations of an observed section. Infer slopes from interior differences.
   const slopes=new Set()
   for(const [p,v] of pairs){
     const i=swap?p&255:p>>>8,j=swap?p>>>8:p&255
     if(i===255||v===lo||v===hi)continue
     const w=val(i+1,j)
     if(w!=null&&w!==lo&&w!==hi)slopes.add(w-v)
   }
   if(slopes.size<=8)for(const k of slopes)for(const anchor of anchors){
     const f=curve(row(anchor),y)
     if(f==null)continue
     const z=k===-1?sub(f,sub(x,anchor)):add(f,mul(sub(x,anchor),k))
     offer('translation',z)
     offer('lower clip',['max',lo,z]);offer('upper clip',['min',hi,z])
     offer('double clip',['max',lo,['min',hi,z]])
   }
 }
 return [...proposals.values()].sort((a,b)=>cost(a.e)-cost(b.e))
}

// Cost-reducing retrieval. Use candidate subexpressions as arguments to an unknown
// export. Quick rejection uses a fingerprint. Check the discovered identity on
// the entire input domain using only the proposed program, never a new label.
const probes=[0,65535,255,65280,0x55aa,0xaa55,...range(16).map(i=>(i*42917+1013)&65535)]
const memo=new Map()
function cover(e){
 if(!ar(e))return masks.map(()=>e)
 const key=sexp(e)
 if(memo.has(key))return memo.get(key)
 const kids=e.slice(1).map(cover)
 const best=masks.map((m,i)=>[e[0],...kids.map(z=>z[i])])
 memo.set(key,best)
 if(cost(e)<2)return best
 const nodes=new Map()
 const target=emit(e),points=probes.slice(),unique=new Set()
 const out=new Int32Array(65536)
 for(let p=0;p<65536;p++){
   const v=out[p]=target(p)
   if(unique.size<64&&!unique.has(v)){unique.add(v);points.push(p)}
 }
 // Pick a witness where each potential argument differs, including rare predicates.
 points.push(...byte.flatMap(i=>[i,i<<8,i*257,(i<<8)|(255-i)]))
 function visit(t){
   if(nodes.has(sexp(t)))return
   const fn=emit(t)
   nodes.set(sexp(t),{t,fn,v:points.map(fn),maps:cover(t)})
   if(ar(t))t.slice(1).forEach(visit)
 }
 e.slice(1).forEach(visit);visit(0)
 const zero=nodes.get('0'),fn=p=>out[p],v=points.map(fn)
 const limit=cost(e)
 const inputs=[...nodes.values()].sort((a,b)=>cost(a.t)-cost(b.t)).slice(0,14)
 for(const a of inputs)for(const b of inputs){
   if(1+cost(a.t)+cost(b.t)>=limit)continue
   candidate:for(const {n,id,m,f} of records){
     if(n===1&&b!==zero)continue
     for(let i=0;i<probes.length;i++)if(f(a.v[i],b.v[i],0)!==v[i])continue candidate
     if(!best.some((z,i)=>!(m&~masks[i])&&1+cost(a.maps[i])+cost(b.maps[i])<cost(z)))continue
     for(let i=probes.length;i<v.length;i++)if(f(a.v[i],b.v[i],0)!==v[i])continue candidate
     const improved=[]
     masks.forEach((mask,i)=>{
       if(m&~mask)return
       const q=[id,...[a.maps[i],b.maps[i],0].slice(0,n)]
       if(cost(q)<cost(best[i]))improved.push([i,q])
     })
     if(!improved.length)continue
     for(let p=0;p<65536;p++)if(f(a.fn(p),b.fn(p),0)!==fn(p))continue candidate
     for(const [i,q] of improved)best[i]=q
   }
 }
 return best
}
// Additional memory-only route: one scalar learned statistic can explain all observations.
function retrieve(pairs){
 const found=[]
 for(const {n,id,m,f} of records)for(const rev of [false,true]){
   const args=[...(rev?['y','x']:['x','y']),0].slice(0,n),e=[id,...args],g=emit(e)
   const table=new Map()
   let lo=Infinity,hi=-Infinity,identity=true
   const ok=pairs.every(([p,v])=>{
     const k=g(p)
     if(v!==k)identity=false
     if(table.has(k))return table.get(k)===v
     table.set(k,v);lo=Math.min(lo,k);hi=Math.max(hi,k)
     return table.size<=512||identity
   })
   if(!ok)continue
   if(identity)found.push({kind:'direct',e,m})
   else if(hi-lo+1===table.size&&table.size>=2&&table.size<=512){
     const h=curve(range(table.size).map(i=>table.get(lo+i)),sub(e,lo))
     if(h!=null&&cost(h)<=32){
       const fn=emit(h)
       if(pairs.every(([p,v])=>fn(p)===v))found.push({kind:'retrieved statistic',e:h,m})
     }
   }
 }
 return found
}
// Structural control uses the same training bank and the same subgoals.
// A binding has to reproduce the proposed syntax tree exactly.
const syntax=process.argv.includes('--syntax'),plain=process.argv.includes('--plain')
const terms=syntax?fs.readFileSync('terms.txt','utf8').trim().split('\n').map(line=>
 JSON.parse(line.toLowerCase().replaceAll('(','[').replaceAll(')',']').replace(/:(\w+)/g,'"$1"').replaceAll(' ',','))):[]
function structural(e){
 if(!ar(e))return e
 const key=sexp(e)
 if(memo.has(key))return memo.get(key)
 let best=[e[0],...e.slice(1).map(structural)]
 const nodes=new Map()
 function visit(t){nodes.set(sexp(t),t);if(ar(t))t.slice(1).forEach(visit)}
 e.slice(1).forEach(visit);visit(0)
 const allowed=[...nodes.values()].sort((a,b)=>cost(a)-cost(b)).slice(0,14).map(sexp)
 for(const [i,term] of terms.entries()){
   const env={z:0}
   function unify(a,b){
     if(typeof a==='number')return a===b
     if(ar(a))return ar(b)&&a.length===b.length&&a[0]===b[0]&&a.slice(1).every((q,j)=>unify(q,b[j+1]))
     if(!(a in env))env[a]=b
     return sexp(env[a])===sexp(b)&&allowed.includes(sexp(b))
   }
   if(!unify(term,e))continue
   const args=[env.x??0,env.y??0,0].slice(0,records[i].n)
   if(1+args.reduce((s,v)=>s+cost(v),0)>=cost(e))continue
   const q=[records[i].id,...args.map(structural)]
   if(cost(q)<cost(best))best=q
 }
 memo.set(key,best)
 return best
}
const feedback=process.argv.includes('--feedback')?load('extra'):null
const output={}
const describe=({kind,e})=>({kind,expr:sexp(e),cost:cost(e)})
for(const id of queries){
 const pairs=load(id)
 if(feedback)pairs.push(...feedback[id])
 if(dense){
   const seen=new Set(pairs.map(x=>x[0])),buf=fs.readFileSync(id+'.bin')
   for(let p=0;p<65536;p++)if(!seen.has(p))pairs.push([p,buf.readInt32LE(4*p)])
 }
 const raw=propose(pairs)
 if(plain||syntax){
   const options=syntax?raw.map(({kind,e})=>({kind,e:structural(e)})).sort((a,b)=>cost(a.e)-cost(b.e)):raw
   output[id]=options.length?describe(options[0]):null
   continue
 }
 const retrieved=retrieve(pairs)
 const options=raw.map(({kind,e})=>({kind,maps:cover(e)}))
 const row={raw:raw.length?describe(raw[0]):null,n:raw.length,stats:retrieved.length}
 masks.forEach((m,i)=>{
   const choices=[...options.map(a=>({kind:a.kind,e:a.maps[i]})),...retrieved.filter(a=>!(a.m&~m))]
   choices.sort((a,b)=>cost(a.e)-cost(b.e))
   row[m]=choices.length?describe(choices[0]):null
 })
 output[id]=row
 console.log(id,row.n,row.stats,row.raw?.expr,' -> ',row[31]?.expr)
}
const mode=dense?'full':feedback?'updated':'sample'
fs.writeFileSync(mode+(plain?'-plain':syntax?'-syntax':'-fit')+'.json',JSON.stringify(output,null,2)+'\n')
