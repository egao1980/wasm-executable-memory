// Independent replay of the CL engine's exported calls, without model access.
import fs from 'node:fs';
const engines = new Map();
let checked = 0, mismatches = 0, traps = 0;
for (const line of fs.readFileSync("build/audit.tsv","utf8").trim().split("\n")) {
  const [build,id,result,n,params,expected] = line.split("\t");
  const args = params.split(",").map(Number);
  if (!engines.has(build)) {
    const mod = new WebAssembly.Module(fs.readFileSync("build/"+build+".wasm"));
    if (WebAssembly.Module.imports(mod).length) throw Error("imports");
    engines.set(build, new WebAssembly.Instance(mod).exports);
  }
  const fn = engines.get(build)[id];
  if (fn.length !== Number(n) || args.length !== 96*n) throw Error(id);
  expected.split(",").forEach((value,i)=>{
    let got;
    try {
      got = fn(...args.slice(i*n,(i+1)*n));
      const width = /char|8_t/.test(result)?8:/short|16_t/.test(result)?16:32;
      if(result === "bool") got = +!!got;
      else if (width < 32) got = /unsigned|uint/.test(result)?
        (got & ((1<<width)-1)) : ((got << (32-width)) >> (32-width));
    } catch(e) {
      if (!(e instanceof WebAssembly.RuntimeError)) throw e;
      got = "TRAP";
      traps++;
    }
    if (String(got)!==value && ++mismatches<=6) console.log(build,id,result,i,value,got);
    checked++;
  });
}
console.log({checked, traps, mismatches});
if(mismatches || checked !== 2*8*241*96) process.exitCode=1;
