import ts from 'typescript'
import {resolve} from 'node:path'
import {spawnSync} from 'node:child_process'

if(process.argv[2]==='app'){
  const r=spawnSync(process.execPath,['node_modules/vue-tsc/bin/vue-tsc.js','--noEmit','--pretty','false','-p','.nuxt/tsconfig.app.json'],{stdio:'inherit'})
  process.exit(r.status??1)
}
const runtime=resolve('.')
const options = {rewriteRelativeImportExtensions:true,allowImportingTsExtensions:true,strict:true,noEmit:true,skipLibCheck:true,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,types:['node']}
const roots=ts.sys.readDirectory(resolve('server'),['.ts']).filter(p=>!p.endsWith('.d.ts')).concat([runtime+'/shared/types.ts',runtime+'/.nuxt/types/nitro-imports.d.ts'])
const program=ts.createProgram(roots,options)
const fs=await import('node:fs')
const diags=ts.getPreEmitDiagnostics(program).filter(d=>{
 if(!d.file?.fileName.replaceAll('\\','/').includes('/server/'))return false
 if(d.code!==2307)return true
 const message=ts.flattenDiagnosticMessageText(d.messageText,' ')
 const name=message.match(/module ['"]([^'"]+)['"]/)?.[1];if(!name)return true
 if(!name.startsWith('.'))return true
 const dir=d.file.fileName.replaceAll('\\','/').split('/').slice(0,-1).join('/')
 const target=resolve(dir,name)
 return ['ts','d.ts','js','/index.ts'].some(ext=>fs.existsSync(target+ext))
})
const out=ts.formatDiagnosticsWithColorAndContext(diags,{getCurrentDirectory:()=>runtime,getCanonicalFileName:f=>f,getNewLine:()=> '\n'})
if(out)console.log(out);else console.log('Server TypeScript check passed.')
process.exitCode=diags.length?1:0
