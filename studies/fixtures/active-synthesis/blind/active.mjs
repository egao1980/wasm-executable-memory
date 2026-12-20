import fs from 'node:fs'
import readline from 'node:readline'
const arm=process.argv[2]
const syntax=arm==='structural'
const library=['semantic','base','shuffled'].includes(arm)?new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync('lib.wasm'))).exports:{}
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

function rng(seed){
 let s=seed>>>0
 return n=>{s^=s<<13;s^=s>>>17;s^=s<<5;return Math.floor((s>>>0)*n/4294967296)}
}
function shuffled(rand){
 const a=byte.slice()
 for(let i=a.length-1;i>0;i--){const j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}
 return a
}
function fingerprint(){
 const weights=byte.map(()=>0)
 if(syntax){
   for(const t of fs.readFileSync('terms.txt','utf8').trim().split('\n')){
     const values=new Set((t.match(/-?\d+/g)||[]).map(v=>Math.abs(+v)).filter(v=>v<256))
     for(const v of values)weights[v]++
   }
 }else if(['semantic','base','shuffled'].includes(arm)){
   // Each procedure gets one vote spread over its abrupt slope changes.
   for(const line of fs.readFileSync('lib.csv','utf8').trim().split('\n').slice(1)){
     const [id,,arity,mask]=line.split(',')
     if(arm==='base'&&+mask)continue
     const fn=library[id],events=new Set()
     for(const k of [0,1,255]){
       for(const reverse of [false,true]){
         if(reverse&&+arity===1)continue
         const v=byte.map(i=>reverse?fn(k,i,0):fn(i,k,0))
         for(let i=1;i<255;i++)if((v[i]-v[i-1]|0)!==(v[i+1]-v[i]|0))events.add(i)
       }
     }
     for(const i of events)weights[i]+=1/events.size
   }
 }
 return weights
}
const profile=fingerprint()
function* solve(seed){
 const tie=shuffled(rng(seed^0x36afd112))
 const prior=arm==='shuffled'?shuffled(rng(seed^0x6789ab53)).map(i=>profile[i]):profile
 const order=arm==='ascending'?byte:arm==='dyadic'?tie.sort((a,b)=>((a&-a)===a?0:1)-((b&-b)===b?0:1)||a-b):tie.sort((a,b)=>prior[b]-prior[a])
 const points=new Map(),rand=rng(seed),check=rng(seed^0xa513680f)
 const got=(p)=>points.get(p)
 function* ask(x,y,reason){
   const p=256*x+y
   if(!Number.isInteger(p)||x<0||x>255||y<0||y>255)throw Error('invalid coordinate')
   if(!points.has(p)){
     if(points.size>=512)throw Error('budget')
     const v=yield [p,reason]
     points.set(p,v)
   }
   return got(p)
 }
 function* packed(p,reason){return yield* ask(p>>>8,p&255,reason)}
 for(const p of [0,65535,255,65280])yield* packed(p,'initial')
 while(points.size<8)yield* packed(rand(65536),'initial')
 const initial=[...points],z=got(0),h=got(65535)
 const fits=f=>{for(const [p,v] of points)if(f(p)!==v)return false;return true}
 // Ask a point that most evenly separates predictions. Never see the verifier.
 function* decide(kind,expressions){
   let list=expressions.filter(e=>e!=null&&cost(e)<=32).map(e=>({e,f:emit(e)})).filter(o=>fits(o.f)).sort((a,b)=>cost(a.e)-cost(b.e))
   if(!list.length)return
   const pool=byte.flatMap(i=>[257*i,i*256+255-i,256*i,i,255*256+i,i*256+255])
   for(let i=0;i<128;i++)pool.push(check(65536))
   while(list.length>1){
     let best=-1,max=0
     for(const p of pool){
       if(points.has(p))continue
       const counts=new Map()
       for(const {f} of list){const v=f(p);counts.set(v,(counts.get(v)||0)+1)}
       const score=list.length**2-[...counts.values()].reduce((s,x)=>s+x*x,0)
       if(score>max){best=p;max=score}
     }
     if(!max)break
     const v=yield* packed(best,'disagreement')
     list=list.filter(o=>o.f(best)===v)
   }
   if(!list.length)return
   for(let i=0;i<8;){
     const p=check(65536)
     if(points.has(p))continue
     const v=yield* packed(p,'guard')
     list=list.filter(o=>o.f(p)===v)
     if(!list.length)return
     i++
   }
   return {kind,e:list[0].e}
 }
 const x='x',y='y'
 let result
 // Constant signatures can hide a sparse event on either axis.
 if(initial.every(([,v])=>v===z)){
   for(const i of order){
     if(!i)continue
     const r=yield* ask(i,0,'exception'),c=yield* ask(0,i,'exception')
     if(r===z&&c===z)continue
     if((yield* ask(i,i,'interaction'))!==z){
       const row=['eq',x,i],col=['eq',y,i]
       result=yield* decide('axis exception',[
         ['if',row,r,['if',col,c,z]],['if',col,c,['if',row,r,z]]])
       if(result)return result
     }
     break
   }
 }
 const seen=[...points.values()],lo=Math.min(...seen),hi=Math.max(...seen)
 // Recover an interval around a witness by querying its two uncertain boundaries.
 function* interval(start,end,witness,test){
   function* edge(a,b){
     while(Math.abs(a-b)>1){
       const mid=Math.floor((a+b)/2)
       if(yield* test(mid))b=mid
       else a=mid
     }
     return b
   }
   return [yield* edge(start-1,witness),yield* edge(end+1,witness)]
 }
 const within=(u,l,h)=>l===h?['eq',u,l]:['and',['gt',u,l-1],['lt',u,h+1]]
 if(lo===0&&hi===1&&z===1&&h===1&&got(255)===0&&got(65280)===0){
   // Hypothesize one offset between equivalent intervals. Sweep the offsets in prior order.
   outer:for(const d of order){
     if(!d)continue
     for(const a of [1,2]){
       const i=Math.floor(a*(255-d)/3)
       if(!(yield* ask(i,i+d,'offset')))continue
       if(!(yield* ask(i+d,i,'symmetry')))break outer
       const [l,r]=yield* interval(0,255-d,i,function*(k){return yield* ask(k,k+d,'edge')})
       const canon=u=>['if',within(u,l+d,r+d),sub(u,d),u]
       result=yield* decide('equivalence',[['eq',canon(x),canon(y)]])
       if(result)return result
       break outer
     }
   }
 }
 if(lo!==hi&&seen.every(v=>v===lo||v===hi)&&z===h){
   for(const rev of [false,true]){
     const ax=i=>rev?i<<8:i
     const probe=function*(i){return (yield* packed(ax(i),'edge'))!==z}
     let i=byte.find(j=>points.has(ax(j))&&got(ax(j))!==z)
     if(i==null&&initial.some(([p,v])=>v!==z&&(rev?p>>>8> (p&255):(p&255)>p>>>8))){
       for(const [p,v] of initial)if(v!==z){const d=Math.abs((p>>>8)-(p&255));if(yield* probe(d)){i=d;break}}
     }
     if(i==null)continue
     const [l,r]=yield* interval(0,255,i,probe)
     const v=got(ax(i))
     result=yield* decide('interval',[rev?x:y,rev?sub(x,y):sub(y,x),['abs',sub(x,y)]].map(u=>['if',within(u,l,r),v,z]))
     if(result)return result
   }
 }
 const candidates=[]
 for(const op of ['min','max'])for(let i=0;i<9;i++)for(let j=0;j<9;j++)candidates.push([op,shift(x,-i),shift(y,-j)])
 for(const [p,v] of initial){
   if(v===lo||v===hi)continue
   for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
     const c=v-i*(p>>>8)-j*(p&255)
     const a=add(add(mul(x,i),mul(y,j)),c)
     candidates.push(a,['min',hi,['max',lo,a]])
   }
   break
 }
 result=yield* decide('extrema or affine',candidates)
 if(result)return result
 // Test independent bit responses on the two axes.
 function* bits(u,axis){
   const groups=new Map()
   for(let i=0;i<8;i++){
     const v=yield* packed(axis(1<<i),'bit basis')
     if(v===0)continue
     const k=Math.log2(v)-i
     if(!Number.isInteger(k))return
     groups.set(k,(groups.get(k)||0)|(1<<i))
   }
   return [...groups].map(([k,m])=>shift(m===255?u:['and',u,m],k)).reduce((a,b)=>a===0?b:['or',a,b],0)
 }
 if(z===0&&h===(got(255)|got(65280))){
   const a=yield* bits(x,i=>i*256),b=yield* bits(y,i=>i)
   if(a!=null&&b!=null){
     result=yield* decide('bit groups',[['or',a,b],add(a,b),['xor',a,b]])
     if(result)return result
   }
 }
 // Adaptive linear splines. Split an interval if slopes disagree, then validate the result.
 function* section(axis,u){
   const values=new Map()
   function* value(i){
     if(!values.has(i))values.set(i,yield* packed(axis(i),'section'))
     return values.get(i)
   }
   function* split(a,b){
     if(b-a<=1)return
     const m=(a+b)>>1,A=yield* value(a),B=yield* value(b)
     const d=(B-A)/(b-a),mid=yield* value(m)
     if(Number.isInteger(d)&&mid===A+d*(m-a)&&(yield* value(a+1))===A+d&&(yield* value(b-1))===B-d)return
     yield* split(a,m);yield* split(m,b)
   }
   yield* split(0,255)
   const knots=[...values.keys()].sort((a,b)=>a-b)
   let e=values.get(0),last=0
   for(let j=0;j<knots.length-1;j++){
     const a=knots[j],b=knots[j+1],d=(values.get(b)-values.get(a))/(b-a)
     if(d!==last)e=add(e,mul(a?['max',0,sub(u,a)]:u,d-last))
     last=d
   }
   return e
 }
 if(z+h===got(255)+got(65280)){
   const a=yield* section(i=>i<<8,x),b=yield* section(i=>i,y)
   result=yield* decide('additive sections',[sub(add(a,b),z)])
   if(result)return result
 }
 for(const rev of [false,true]){
   if(got(rev?65280:255)===z)continue
   const b=yield* section(rev?i=>i<<8:i=>i,rev?x:y)
   if(cost(b)>28)continue
   const translations=[]
   for(let i=-4;i<=4;i++){
     const t=add(b,mul(rev?y:x,i))
     translations.push(['max',lo,t],['min',hi,t],['min',hi,['max',lo,t]])
   }
   result=yield* decide('translation',translations)
   if(result)return result
 }
 return {kind:'abstain'}
}
const lines=readline.createInterface({input:process.stdin})[Symbol.asyncIterator]()
function send(q){process.stdout.write(JSON.stringify(q)+'\n')}
async function receive(){return JSON.parse((await lines.next()).value)}
send({order:byte.slice().sort((a,b)=>profile[b]-profile[a]).slice(0,24)})
while(true){
 const seed=await receive()
 if(seed===null)break
 const solver=solve(seed)
 try{
   let next=solver.next()
   while(!next.done){send(next.value);next=solver.next(await receive())}
   send(next.value)
 }catch(e){if(e.message!=='budget')throw e;send({kind:'budget'})}
}
