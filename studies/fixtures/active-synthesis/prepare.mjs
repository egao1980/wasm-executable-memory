import fs from 'node:fs'
import {tasks} from './challenge/tasks.mjs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const {trials,forms}=JSON.parse(fs.readFileSync('results.json'))
const imports=[]
for(const t of tasks.filter(t=>t.split==='test')){
 const trial=trials.find(r=>r.id===t.id&&r.arm==='cold'&&r.pass)
 if(!trial)continue
 const f=forms.find(f=>f.n===trial.nPlan)
 assert.ok(f.pass)
 imports.push({id:t.id,title:t.title,domain:t.domain,file:f.path,entry:'apply',sha256:createHash('sha256').update(fs.readFileSync(f.path+'.wasm')).digest('hex')})
}
fs.writeFileSync('annotations.json',JSON.stringify(imports,null,2)+'\n')
fs.writeFileSync('checks/import.sexp',imports.map(r=>'("'+r.id+'" "'+r.file+'")').join('\n')+'\n')
