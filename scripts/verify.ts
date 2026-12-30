import {spawnSync} from 'node:child_process'
import {resolve} from 'node:path'
let rc=0
for(const [label,args] of [
 ['unit tests',['node_modules/vitest/vitest.mjs','run','--reporter=dot','--no-color']],
 ['styles and templates',['scripts/check-templates.mjs']],['server types',['scripts/check-types.mjs','server']],['client types',['scripts/check-types.mjs','app']],
]){const x=spawnSync(process.execPath,args,{stdio:'inherit',encoding:'utf8',maxBuffer:16*1024*1024,env:{...process.env,NODE_NO_WARNINGS:'1'},cwd:resolve(import.meta.dirname,'..')});console.log(label+': '+(x.status===0?'PASS':'FAIL'));if(x.status!==0)rc=1}
process.exit(rc)
