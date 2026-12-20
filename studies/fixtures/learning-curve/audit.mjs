import {readFileSync,existsSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const read=n=>readFileSync(n),sha=b=>createHash('sha256').update(b).digest('hex');
const initial=n=>existsSync('initial/'+n)?'initial/'+n:n;
function check(manifest,resolve=n=>n){
 for(const line of read(manifest).toString().trim().split('\n')){
  const [hash,file]=line.split('  ');
  assert.equal(sha(read(resolve(file))),hash,file);
 }
}
check('pre-reveal.sha256',initial);
check('replay.sha256');
check('start.sha256');check('primary.sha256');
const data=JSON.parse(read('results.json')),keys=JSON.parse(read('mapping.json'));
assert.deepEqual(execFileSync('wasm2wat',['initial/10/masked.wasm']),execFileSync('wasm2wat',['10/masked.wasm']));
let bank=7222,extra=0,novel=0;
const csv=['id,library,version,domain,starting_bank,eligible_forms,fixed_forms,growing_forms,added_to_bank,ending_bank,instructions,eligible_instructions,fixed_matched,growing_matched,fixed_sites,growing_sites,fixed_work_sites,growing_work_sites,fixed_work_instructions,growing_work_instructions,learned_work_calls,learned_setup_calls,primary_cases'];
for(const r of data){
 const {id,before,after,fixed:f,growing:g}=r;
 check(initial(id+'/locked.sha256'),initial);
 check(id+'/locked.sha256');
 assert.equal(before,bank);
 bank+=r.forms-g.forms;
 assert.equal(after,bank);
 if(+id>=10)for(const name of ['shapes.wasm','probes.wasm','shapes.tsv','probes.tsv','blind.json','blind.tsv','stats.txt'])assert.deepEqual(read('initial/'+id+'/'+name),read(id+'/'+name));
 assert(g.ins>=f.ins&&g.forms>=f.forms);
 const {fixed,growing}=r.runs,k=keys[id];
 extra+=g.forms-f.forms;novel+=r.forms-g.forms;
 csv.push([id,k.package,k.version,k.domain,before,r.forms,f.forms,g.forms,r.forms-g.forms,after,r.instructions,r.eligible,f.ins,g.ins,f.sites,g.sites,fixed.all.workSites,growing.all.workSites,fixed.all.workIns,growing.all.workIns,growing.learned.work,growing.learned.setup,r.tests].join(','));
}
assert.equal(data.length,12);
writeFileSync('curve.csv',csv.join('\n')+'\n');
console.log('Verified original blind chain, corrected replay, primary results and bank growth.',{bank,extra,novel});
