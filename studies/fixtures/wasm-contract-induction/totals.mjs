import {read} from './runtime.mjs';
import fs from 'node:fs';
const sets=['roles','conditions','followup','sweep'];
const totals=['group,source,metric,sum'];
for(const group of ['bank','stress']){
 for(const source of sets){
  const rows=read(source).filter(r=>r.group===group);
  const sums={};
  for(const key of Object.keys(rows[0]).slice(2)){
   if(rows.some(r=>isNaN(Number(r[key]))))continue;
   const n=rows.reduce((a,r)=>a+Number(r[key]),0);sums[key]=n;
   totals.push([group,source,key,n].join(','));
  }
  console.log(group,source,JSON.stringify(sums));
 }
}
fs.writeFileSync('totals.csv',totals.join('\n')+'\n');
