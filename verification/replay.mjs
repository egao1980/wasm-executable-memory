import fs from 'node:fs';
import assert from 'node:assert/strict';
import {compare,counterexamples} from './tools/replay.mjs';
const corpus=JSON.parse(fs.readFileSync('corpus.json'));
const runSaved=process.argv.includes('--saved');
const facts=runSaved?JSON.parse(fs.readFileSync('counterexamples.json')):counterexamples(fs.readFileSync('work/verdicts.csv','utf8'));
const known=new Map(facts.map(f=>[f.id,f]));
const learned=new Set(),results=['pair,first_difference,original,replacement,earlier_probe'];
let saved=0;
for(const id of Object.keys(corpus.bridges)){
  const run=compare(corpus,id),fact=known.get(id);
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
