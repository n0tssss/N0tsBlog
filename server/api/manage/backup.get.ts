import { runtimeSecrets } from '../../utils/workspace-start'
import { apiHeaders } from '../../utils/api'
 import { createCipheriv, createHash, randomBytes } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { fail, BlogError } from '../../domain/errors'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
export default defineEventHandler(async event=>{
 apiHeaders(event)
 let scratch=''
 try{
 const runtime=useRuntimeConfig(),config=useRuntimeConfig(),db=useDb(),{user}=requireViewer(event,db,1,true)
 if(user.role!==1)fail(403,'仅站长可以备份全部站点数据')
 const keySecret=String(runtimeSecrets.get(runtime)||runtime.backupSecret||process.env.NUXT_BACKUP_SECRET||'');if(keySecret.length<32)fail(503,'备份密钥未初始化，请检查 .data/runtime.secret')
 scratch=mkdtempSync(join(tmpdir(),'n0ts-backup-'))
 try{
  const target=join(scratch,'snapshot.sqlite')
  // VACUUM INTO is itself a snapshot transaction and must not be nested in
  // SQLite's explicit BEGIN IMMEDIATE transaction. The source DB stays read-only.
  db.exec("VACUUM INTO '"+target.replaceAll("'","''")+"'")
  const snapshot=readFileSync(target)
  if(!snapshot)fail(500,'未能建立数据库快照')
  const bytes=readFileSync(target)
  if(bytes.length>64*1024*1024)fail(413,'备份超过单文件上限 64 MB，请使用停服复制数据目录的方法')
  const salt=randomBytes(16),iv=randomBytes(12)
  const key=createHash('sha256').update('n0ts-backup-v1').update(salt).update(keySecret).digest()
  const keyCheck=createHash('sha256').update('n0ts-backup-check-v1').update(key).digest().subarray(0,8)
  const cipher=createCipheriv('aes-256-gcm',key,iv)
  const encrypted=Buffer.concat([cipher.update(bytes),cipher.final(),cipher.getAuthTag()])
  // Raw snapshot is local-only and removed even if response serialization fails.
  setResponseHeader(event,'Cache-Control','no-store')
  setResponseHeader(event,'Content-Disposition',`attachment; filename=n0ts-${new Date().toISOString().slice(0,10)}.blogbackup`)
  setResponseHeader(event,'Content-Type','application/octet-stream')
  return Buffer.concat([Buffer.from('N0TSBACKUP01'),salt,iv,keyCheck,encrypted])
 }finally{if(scratch)rmSync(scratch,{recursive:true,force:true})}
 }catch(error){if(error instanceof BlogError){setResponseStatus(event,error.status);return {code:error.status,msg:error.message,data:null,error:error.code}}throw error}
})
