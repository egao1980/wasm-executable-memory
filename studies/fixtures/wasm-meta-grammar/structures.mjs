// Post-scoring only. This script never participates in inference or adapter search.
import fs from 'node:fs';
function read(file){
 const [head,...rows]=fs.readFileSync(file+'.csv','utf8').trim().split('\n');
 return rows.map(r=>Object.fromEntries(r.split(',').map((v,i)=>[head.split(',')[i],v])));
}
const plans=read('programs'),induction=read('induction');
const key=new Map([...read('scoring/key'),...read('scoring/stress-key')].map(k=>[k.opaque,k.layout.split('_')]));
const out=['group,feature,expected,observed,exact_count_and_size,missing,excess'];
for(const group of ['bank','stress']){
 const rows=induction.filter(r=>r.group===group);
 const evidence=rows.map(r=>{
  const fields=plans.filter(f=>f.plan===r.plan),arm=fields.filter(f=>+f.residue===0),layout=key.get(r.opaque);
  const runs=arm.filter(f=>f.expression==='input'&&+f.i_stride>0);
  const tag=arm.find(f=>f.expression==='literal'&&f.constant==='0');
  const alternate=tag&&fields.find(f=>+f.residue===1&&f.expression==='literal'&&f.constant==='1'&&tag.base===f.base&&tag.n_slope===f.n_slope);
  return {
   stream:[layout.filter(t=>t.startsWith('v')).map(()=>1),runs.filter(f=>+f.i_stride===+f.width).map(f=>+f.i_stride)],
   records:[layout.filter(t=>t.startsWith('a')).map(t=>+t.slice(1)),runs.filter(f=>arm.some(g=>g.expression==='i'&&g.n_slope===f.n_slope&&g.i_stride===f.i_stride&&Math.abs(+g.base-f.base)<+f.i_stride)).map(f=>+f.i_stride)],
   tag:[layout.filter(t=>t.startsWith('u')).map(()=>2),alternate&&fields.some(f=>f.expression==='end'&&+f.residue===1)?[2]:[]]
  };
 });
 for(const k of ['stream','records','tag']){
  const pairs=evidence.map(e=>e[k]);
  const total=fn=>pairs.reduce((a,[t,p])=>a+fn(t,p),0);
  out.push([group,k,total(t=>t.length),total((t,p)=>p.length),total((t,p)=>Number(t.length>0&&t.join()===p.join())),total((t,p)=>Math.max(0,t.length-p.length)),total((t,p)=>Math.max(0,p.length-t.length))].join(','));
 }
}
fs.writeFileSync('structures.csv',out.join('\n')+'\n');
console.log(out.join('\n'));
