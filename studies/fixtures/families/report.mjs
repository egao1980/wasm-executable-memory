import fs from 'node:fs'
import vm from 'node:vm'
const read=(f,e='utf8')=>fs.readFileSync(f,e),top=read('baseline/semantic.html').split('<header>')[0].replace('Semantic loops / Семантика циклов','Procedure families / Семейства процедур')
const obj={...JSON.parse(read('summary.json')),wasm:read('families.wasm','base64'),strict:read('strict-kernels.wasm','base64')}
const report=top+read('report.template').replace('__DATA__',()=>JSON.stringify(obj))
new vm.Script(report.split('<script>')[1].split('</script>')[0])
fs.writeFileSync('families.html',report)
fs.writeFileSync('families-ru.html',report.replace("let ru=location.hash==='#ru'","let ru=location.hash!=='#en'"))
