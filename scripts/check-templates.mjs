import {globSync,readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {parse,compileTemplate} from '@vue/compiler-sfc'
import {createServer} from 'vite'
const vue=createRequire(import.meta.url)('@vitejs/plugin-vue')
const less=createRequire(import.meta.url)('less');let bad=0
for(const name of globSync(['app/**/*.less','app/**/*.vue','app/*.vue'])){try{
 if(name.endsWith('.less'))await less.render(readFileSync(name,'utf8'),{filename:name})
 else {
  const d=parse(readFileSync(name,'utf8'));if(d.errors.length)throw Error(d.errors[0].message)
  if(d.descriptor?.template){const r=compileTemplate({filename:name,id:'check',source:d.descriptor.template.content,compilerOptions:{isCustomElement:(tag)=>tag==='el-pagination'}});if(r.errors.length)throw Error(typeof r.errors[0]==='string'?r.errors[0]:r.errors[0].message)}
 }
}catch(e){bad++;console.error(name,e.message, e.loc?.start?JSON.stringify(e.loc.start):'')}}
if(bad)process.exit(1);console.log('Vue templates and Less styles compile successfully.')
