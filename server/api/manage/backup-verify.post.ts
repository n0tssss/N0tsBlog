import { apiRoute } from '../../utils/api'
import { createDecipheriv,createHash,randomBytes } from 'node:crypto'
import { writeFileSync,rmSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { fail } from '../../domain/errors'
import { runtimeSecrets } from '../../utils/workspace-start'
import { databasePath } from '../../database/connection'
import { audit } from '../../repositories/manage'
import { resolve,dirname } from 'node:path'
export default apiRoute(async event=>{
 const config=useRuntimeConfig(),db=useDb(),{user}=requireViewer(event,db,1,true);if(user.role!==1)fail(403,'仅站长可以验证恢复文件')
 const raw=(await readBody(event))?.data;if(!Array.isArray(raw)||raw.length>64*1024*1024)return fail(413,'备份最大 64 MB')
 const bytes=Buffer.from(raw);if(bytes.length<100||bytes.subarray(0,12).toString()!=='N0TSBACKUP01')return fail(400,'备份格式不正确')
 const salt=bytes.subarray(12,28),iv=bytes.subarray(28,40),check=bytes.subarray(40,48),cipher=bytes.subarray(48)
 const key=createHash('sha256').update('n0ts-backup-v1').update(salt).update(runtimeSecrets.get(config)||config.backupSecret||process.env.NUXT_BACKUP_SECRET||'').digest()
 if(check.compare(createHash('sha256').update('n0ts-backup-check-v1').update(key).digest().subarray(0,8))!==0)return fail(401,'当前站点密钥不能解密这份备份')
 let plain:Buffer;try{const d=createDecipheriv('aes-256-gcm',key,iv);d.setAuthTag(cipher.subarray(-16));plain=Buffer.concat([d.update(cipher.subarray(0,-16)),d.final()])}catch{return fail(400,'备份已损坏或密钥不符')}
 const scratch=resolve(dirname(databasePath(config.databasePath||'.data/blog.sqlite')),`backup-check-${randomBytes(6).toString('hex')}.sqlite`)
 try{writeFileSync(scratch,plain,{flag:'wx'});const sql=new DatabaseSync(scratch,{readOnly:true});try{const keyCheck=sql.prepare('PRAGMA integrity_check').all() as {integrity_check:string}[];if(keyCheck.length!==1||keyCheck[0]?.integrity_check!=='ok')fail(400,'SQLite 数据库快照未通过完整性检查');const counts=sql.prepare('SELECT (SELECT count(*) FROM articles) AS articles,(SELECT count(*) FROM users WHERE roleId=1) AS owners').get() as {articles:number,owners:number};if(!counts.owners)fail(400,'备份中没有可用的管理员');audit(db,event,'backup.verify',{articles:counts.articles,size:plain.length});return {valid:true,...counts,message:'备份解密成功，数据库完整性和管理员账号均已通过检查。尚未覆盖线上数据，恢复请停服运行 scripts/restore.mjs。'}}finally{sql.close()}}finally{rmSync(scratch,{force:true})}
})
