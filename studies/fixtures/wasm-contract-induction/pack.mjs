// Bundle observations and predictions. No references to the layout key.
import fs from 'node:fs';
const read=f=>{
 const [header,...rows]=fs.readFileSync(f+'.csv','utf8').trim().split('\n');
 return rows.map(r=>Object.fromEntries(r.split(',').map((v,i)=>[header.split(',')[i],v])));
};
const byID=f=>new Map(read(f).map(row=>[row.opaque,row]));
const choices=byID('adapters'),conditions=byID('conditions'),tests=byID('sweep');
const envelope=read('final-effects'),stats=read('effects'),writes=read('programs');
const plans={};
for(const row of writes)(plans[row.plan]??=[]).push([+row.period,+row.residue,+row.base,+row.n_slope,+row.width,row.expression,row.constant===''?null:+row.constant,+row.i_stride]);
const modules={};
for(const c of read('contracts')){
 if(c.group==='training')continue;
 const id=c.opaque,model=conditions.get(id),choice=choices.get(id),evidence=tests.get(id);
 const bounds=c.limits4.split('/').map(Number),regions={};
 for(const [index,role] of ['source','primary','sink'].entries()){
  const detail=stats.find(r=>r.opaque===id&&r.role===role);
  regions[role]={observedBase:bounds.slice(index*2,index*2+2),access:detail.role_train,bounds:{}};
  for(const op of envelope.filter(r=>r.opaque===id&&r.role===role)){
   regions[role].bounds[op.operation]=[+op.zero_length,+op.floor,+op.factor,+op.offset];
  }
 }
 modules[id]={group:c.group,recordArgument:+c.pointer,countArgument:1-(+c.pointer),observedCount:[+c.min,+c.max],
  agreementAtEvenAndOdd:c.limits4===c.limits5,localAmbiguity:+c.ambiguous===1,
  votes:[+choice.votes_first,+choice.votes_branch],adapter:model.tag,plan:model.tag.split('-')[0],regions,
  sinkCoefficients:model.formula.split('/').map(Number),exactAliasWitness:+evidence.alias_changed===1,
  underpredicted:+evidence.sweep_under>0,exactExtents:+evidence.sweep_exact===1};
}
fs.writeFileSync('contracts.json',JSON.stringify({
 status:'empirical hypotheses for the measured call interface',
 warning:'Never use inferred extents or accepted base ranges alone as access controls.',
 planFields:['period','residue','base','nSlope','width','value','constant','iStride'],
 offset:'base + nSlope*n + iStride*i, where i = 0..n-1 for nonzero stride',
 bound:'[zero,floor,k,b] gives zero for n=0 and max(floor,k*n+b) otherwise',
 sink:'[a,b,c,d] means (a*sourceBefore[i] + b*primaryBefore[i] + c*primaryAfter[i] + d) mod 256',
 plans,modules},null,2)+'\n');
console.log({modules:Object.keys(modules).length,plans:Object.keys(plans).length});
