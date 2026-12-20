// Private benchmark generator, never imported by the learner.
import fs from 'node:fs';
let seed=33513;
const rand=m=>(seed=seed*16807%2147483647)%m;
const seq=n=>Array.from({length:n},(_,i)=>i);
function shuffle(a){for(let j=a.length-1;j>0;j--){let k=rand(j+1);[a[k],a[j]]=[a[j],a[k]]}return a}
const ids=shuffle(seq(200)),rows=[];
const trapRows=[];
for(let family=0;family<18;family++){
 const arity=family%7,width=1+(family%4);
 for(const kind of ['native','fixed','scatter','block','wide','mixed','guarded','indirect']){
 const id='u'+String(ids.pop()).padStart(3,'0');
 const args=[],returns=[],ops=[],values=[],effects=[];
 const param=(type='i32')=>{args.push(type);return 'local.get '+(args.length-1)};
 const lit=x=>'i32.const '+x;
 const a=shuffle(seq(arity)),b=shuffle(seq(width));
 const record=['block','mixed','indirect'].includes(kind)?param():null;
 if(kind==='guarded')ops.push(param()+' i32.const 107493 i32.ne if unreachable end');
 const inner=kind==='indirect'?record+' i32.load offset=8':record;
 const gap=4*(1+rand(4)),base=16+4*rand(8);
 const pos=i=>inner+' '+lit(base+gap*i)+' i32.add';
 for(const [j,q] of a.entries()){
   if(kind==='wide'){
    if(j%2===0)param(j+1<a.length?'i64':'i32');
    values[q]='local.get '+(args.length-1)+(args.at(-1)==='i64'?(j%2?' i64.const 32 i64.shr_u':'')+' i32.wrap_i64':'');
   }else if(kind==='scatter')values[q]=param()+' i32.load';
   else if(kind==='fixed')values[q]=lit(640+gap*j)+' i32.load';
   else if(record&&!(kind==='mixed'&&j%2))values[q]=pos(j)+' i32.load';
   else values[q]=param();
 }
 const expr=k=>values.reduce((s,v,i)=>s+' '+v+' i32.const '+(17+family*5+11*i+3*k)+' i32.mul i32.add i32.const '+(3+i+k)+' i32.rotl',lit(251+family*97+7*k));
 for(let j=0;j<b.length;j++){
   const value=expr(b[j]);
   if(kind==='wide'&&j+1<b.length){
     returns.push('i64');effects.push(value+' i64.extend_i32_u '+expr(b[++j])+' i64.extend_i32_u i64.const 32 i64.shl i64.or');
   }else if(kind==='scatter'||kind==='fixed'||kind==='block'||kind==='indirect'||(kind==='mixed'&&j%2===0)){
     const out=kind==='scatter'?param():kind==='fixed'?lit(1440+gap*j):pos(arity+j);
     ops.push(out+' '+value+' i32.store');
   }else{returns.push('i32');effects.push(value)}
 }
 const ty=(name,types)=>types.length?'('+name+' '+types.join(' ')+')':'';
 fs.writeFileSync('opaque/'+id+'.wat','(module (memory (export "memory") 2 2) (func (export "f") '+ty('param',args)+' '+ty('result',returns)+'\n'+[...ops,...effects].join('\n')+'))\n');
 rows.push([id,family,kind,arity,width,args.length,returns.length].join(','));
 if(kind==='native'&&arity)trapRows.push({family,arity,width,wat:fs.readFileSync('opaque/'+id+'.wat','utf8')});
 }}
const witnesses=['opaque,trigger'];
for(const [i,r] of trapRows.entries()){
 const id='u'+String(ids.pop()).padStart(3,'0');
 const trigger=i%3===0?-1:i%3===1?13193+rand(48000):91343823+rand(9921833);
 const extra=' local.get 0 i32.const '+(trigger===-1?0:trigger)+(trigger===-1?' i32.lt_s':' i32.eq')+' i32.xor';
 fs.writeFileSync('opaque/'+id+'.wat',r.wat.trim().slice(0,-2)+extra+'))\n');
 rows.push([id,100+r.family,['sign','rare16','rare32'][i%3],r.arity,r.width,r.arity,r.width].join(','));
 witnesses.push([id,trigger].join(','));
}
fs.writeFileSync('scoring/witness.csv',witnesses.join('\n')+'\n');
fs.writeFileSync('scoring/suite.csv','opaque,family,kind,inputs,outputs,arguments,returns\n'+rows.join('\n')+'\n');
