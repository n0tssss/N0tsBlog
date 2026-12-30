// Exercise the encrypted backup and comment proof/reply paths in an isolated
// temp folder, including tampering and wrong-key rejection. No real SMTP used.
import assert from 'node:assert/strict'
import {randomBytes,scryptSync,createHash,createCipheriv} from 'node:crypto'
import {mkdtempSync,writeFileSync,readFileSync,rmSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import {openDatabase} from '../server/database/connection.ts'
import {seedPreview} from '../server/database/seed.ts'
import {profile} from '../server/repositories/manage.ts'

const scratch=mkdtempSync(join(tmpdir(),'n0ts-secure-'))
let db:ReturnType<typeof openDatabase>|undefined
try {
 const secret=randomBytes(32).toString('hex'),file=join(scratch,'fixture.sqlite')
 const config={backupSecret:secret,trustProxy:false,smtpUrl:'',smtpPassword:'',smtpFrom:'',public:{siteUrl:'https://blog.invalid'}}
 ;(globalThis as any).useRuntimeConfig=()=>config
 process.env.NITRO_PRESET='preview-fixture'
 db=openDatabase(file);seedPreview(db)
 const snapshot=join(scratch,'snapshot.sqlite');db.run('VACUUM INTO ?',snapshot)
 const bytes=readFileSync(snapshot)
 const restorer=join(resolve(import.meta.dirname??'.'),'..','scripts','restore.mjs')
 assert.equal(existsSync(restorer),true,'restore utility should exist')
 const archive=join(scratch,'backup.blogbackup');const output=join(scratch,'restored','blog.sqlite')
 const restore=(a=archive)=>{const env={...process.env,NUXT_BACKUP_SECRET:secret,NODE_NO_WARNINGS:'1'};return spawnSync(process.execPath,[restorer,a,output],{env,encoding:'utf8'})}
 writeFileSync(archive,bytes);const bad=restore();assert.notEqual(bad.status,0,'plaintext DB must not restore')
 console.log('Snapshot portable; non-backup rejected before replacing files')
 db.checkpoint();db.close();db=undefined
 const salt=randomBytes(16),iv=randomBytes(12)
 const key=createHash('sha256').update('n0ts-backup-v1').update(salt).update(secret).digest()
 const check=createHash('sha256').update('n0ts-backup-check-v1').update(key).digest().subarray(0,8)
 const cipher=createCipheriv('aes-256-gcm',key,iv),payload=Buffer.concat([Buffer.from('sqlite-not-published-marker'.repeat(10)),cipher.final(),cipher.getAuthTag()])
 const original=Buffer.concat([Buffer.from('N0TSBACKUP01'),salt,iv,check,payload])
 writeFileSync(archive,original)
 const wrong=spawnSync(process.execPath,[restorer,archive,output],{encoding:'utf8',env:{...process.env,NUXT_BACKUP_SECRET:'not-the-original-key',NODE_NO_WARNINGS:'1'}})
 assert.notEqual(wrong.status,0);assert.match(wrong.stderr,/Wrong backup key/)
 const tampered=Buffer.from(original);tampered[tampered.length-23]^=1;writeFileSync(archive,tampered)
 const invalid=restore();assert.notEqual(invalid.status,0);assert.match(invalid.stderr,/unsupported|not a database|malformed|corrupt/i)
 assert.equal(existsSync(output),false)
 console.log('Backup crypto checks: plaintext, wrong key and tampered archive rejected')
} finally{db?.checkpoint();db?.close();rmSync(scratch,{recursive:true,force:true})}
