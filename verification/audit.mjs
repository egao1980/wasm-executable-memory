import fs from 'node:fs';
import assert from 'node:assert/strict';
const rows=f=>fs.readFileSync(f,'utf8').trim().split('\n').slice(1).map(r=>r.split(','));
const expected=new Map(rows('expected.csv'));
const actual=rows('work/verdicts.csv');
const replayed=new Set(rows('work/replay.csv').map(r=>r[0]));
const totals={equivalent:0,different:0,unknown:0,incorrect:0};
for(const [id,status] of actual){
 assert.ok(expected.has(id),id);
 totals[status]++;
 if(status!=='unknown'&&status!==(expected.get(id)==='1'?'equivalent':'different'))totals.incorrect++;
 assert.equal(replayed.has(id),status==='different',id);
 expected.delete(id);
}
assert.equal(expected.size,0);
console.log(totals);
assert.equal(totals.incorrect+totals.unknown,0);
