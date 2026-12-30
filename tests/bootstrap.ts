// First-run bootstrap with an isolated database and in-memory runtime mapping.
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {verifyPassword} from '../server/utils/security.ts'
const root=mkdtempSync(join(tmpdir(),'n0ts-bootstrap-'))
try{
 const file=join(root,'blog.sqlite')
 const runtime={backupSecret:'',databasePath:file,public:{siteUrl:'http://127.0.0.1:3000'},smtpUrl:'',smtpPassword:'',smtpFrom:''}
 let db:any
 ;(globalThis as any).useRuntimeConfig=()=>runtime
 ;(globalThis as any).useDb=()=>db
 Object.keys(process.env).filter(k=>k.startsWith('NUXT_ADMIN')).forEach(k=>delete process.env[k])
 const {prepareWorkspace}=await import('../server/utils/workspace-start.ts')
 const {openDatabase}=await import('../server/database/connection.ts')
 db=openDatabase(file)
 Object.assign(process.env,{NUXT_ADMIN_EMAIL:'owner@example.invalid',NUXT_ADMIN_PASSWORD:'IntegrationOnly!Random-LongPassword#73',NUXT_ADMIN_INITIALIZE:'1',NUXT_ADMIN_ACCOUNT:'fixtureowner'})
 try{prepareWorkspace()}finally{for(const key of ['NUXT_ADMIN_EMAIL','NUXT_ADMIN_PASSWORD','NUXT_ADMIN_INITIALIZE','NUXT_ADMIN_ACCOUNT'])delete process.env[key]}
 const storedSecret=readFileSync(join(root,'runtime.secret'),'utf8');assert.ok(storedSecret.length>=32);const secretMap=await import('../server/utils/workspace-start.ts').then(m=>m.runtimeSecrets);assert.equal(secretMap.get(runtime),storedSecret)
 const inspect=new DatabaseSync(file,{readOnly:true})
 try{
  const owner=inspect.prepare('SELECT account,password,email,roleId FROM users').get() as any
  assert.equal(owner.account,'fixtureowner');assert.equal(owner.roleId,1)
  assert.equal(verifyPassword('IntegrationOnly!Random-LongPassword#73',owner.password).ok,true)
  assert.equal((inspect.prepare('SELECT count(*) AS n FROM articles').get() as any).n,0)
 }finally{inspect.close()}
 db.checkpoint();db.close();await import('../server/utils/workspace-start.ts').then(m=>m.runtimeSecrets.delete(runtime))
 console.log('First-run bootstrap passed with real SQLite and scrypt')
}finally{setTimeout(()=>{try{rmSync(root,{recursive:true,force:true,maxRetries:6,retryDelay:100})}catch{}},150).unref()}
