import fs from 'node:fs';
const {abi,code,bridges}=JSON.parse(fs.readFileSync('corpus.json'));
fs.mkdirSync('work',{recursive:true});
fs.mkdirSync('work/proofs',{recursive:true});
const ids=Object.keys(bridges);
for(const [id,blob] of Object.entries({...code,...bridges})){
 if(!/^u\d+(?:-u\d+)?$/.test(id))throw Error(id);
 fs.writeFileSync('work/'+id+'.wasm',Buffer.from(blob,'base64'));
}
const list=xs=>'('+xs.join(' ')+')';
const bool=x=>x?'t':'nil';
const spec=ids.map(id=>{
 const [a,b]=id.split('-'),{roots,edges}=abi[a];
 const bases=Object.values(roots);
 const pointers=Object.keys(roots).map(Number);
 const links=edges.map(({at,to})=>{
   const i=bases.findIndex(p=>at>=p&&at<p+1024);
   if(i<0)throw Error('Missing origin');
   const out=list([i,at-bases[i],bases.length]);
   bases.push(to);
   return out;
 });
 return list([JSON.stringify(a),JSON.stringify(b),bool(abi[a].reverse),bool(abi[b].reverse),list(pointers),list(links)]);
});
fs.writeFileSync('work/jobs.sexp',spec.join('\n')+'\n');
