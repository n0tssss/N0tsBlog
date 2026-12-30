// Offline restore exercise, using only an isolated synthetic DB and random test key.
import assert from 'node:assert/strict'
import { createCipheriv, createHash, randomBytes } from 'node:crypto'
import { spawn, spawnSync } from 'node:child_process'
import { createServer } from 'node:net'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { once } from 'node:events'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
const root=resolve(fileURLToPath(new URL('..',import.meta.url))), scratch=mkdtempSync(join(tmpdir(),'n0ts-restore-check-'))
const secret=randomBytes(48).toString('hex')
let server
try{
 const port=await new Promise(ok=>{const n=createServer();n.listen(0,'127.0.0.1',()=>{const p=n.address().port;n.close(()=>ok(p))})}),base=`http://127.0.0.1:${port}`
 server=spawn(process.execPath,[join(root,'.output/server/index.mjs')],{cwd:root,env:{...process.env,PORT:String(port),HOST:'127.0.0.1',NITRO_PRESET:'preview-fixture',NUXT_DATABASE_PATH:join(scratch,'source.sqlite'),NUXT_BACKUP_SECRET:secret,NUXT_SITE_URL:base,NODE_NO_WARNINGS:'1'},stdio:'ignore'})
 for(let n=0;n<140;n++){if(await fetch(base+'/api/public/config').then(r=>r.ok).catch(()=>false))break;if(n===139)throw Error('temporary preview server unavailable');await new Promise(r=>setTimeout(r,100))}
 const login=await fetch(base+'/api/auth/login',{method:'POST',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify({account:'owner',password:'!preview-disabled!'})})
 assert.equal(login.status,200);const cookie=login.headers.get('set-cookie').split(';')[0]
 const csrf=JSON.parse(await login.clone().text()).data.csrf
 const backup=await fetch(base+'/api/manage/backup',{headers:{cookie,'x-blog-csrf':csrf}});assert.equal(backup.status,200)
 const bytes=Buffer.from(await backup.arrayBuffer()),header=bytes.subarray(0,12).toString()
 assert.equal(header,'N0TSBACKUP01');assert.ok(!bytes.includes(Buffer.from('把日常写成可被发现的内容')))
 const path=join(scratch,'restore.blogbackup');writeFileSync(path,bytes)
 const restored=join(scratch,'restored.sqlite')
 const result=spawnSync(process.execPath,[join(root,'scripts/restore.mjs'),path,restored],{env:{...process.env,NUXT_BACKUP_SECRET:secret},encoding:'utf8'});assert.equal(result.status,0,result.stderr.slice(0,280))
 const expected=new DatabaseSync(join(scratch,'source.sqlite'),{readOnly:true}),actual=new DatabaseSync(restored,{readOnly:true})
 try{for(const table of ['articles','users','article_tag','menus']){assert.deepEqual(actual.prepare(`SELECT * FROM ${table} ORDER BY id`).all(),expected.prepare(`SELECT * FROM ${table} ORDER BY id`).all(),`Restored ${table} differs`)}assert.equal(actual.prepare('PRAGMA integrity_check').get().integrity_check,'ok')}finally{expected.close();actual.close()}
 const wrongpath=join(scratch,'must-not-exist.sqlite')
 const wrong=spawnSync(process.execPath,[join(root,'scripts/restore.mjs'),path,wrongpath],{env:{...process.env,NUXT_BACKUP_SECRET:randomBytes(48).toString('hex')},encoding:'utf8'})
 assert.notEqual(wrong.status,0);assert.throws(()=>readFileSync(wrongpath))
 console.log('Encrypted owner backup -> offline restore matches all selected seeded tables and correct key rejects wrong key')
}catch(error){console.error(error.message);process.exitCode=1}finally{if(server&&server.exitCode===null){server.kill();await once(server,'exit').catch(()=>{})}try{rmSync(scratch,{recursive:true,force:true,maxRetries:8,retryDelay:80})}catch{}}
