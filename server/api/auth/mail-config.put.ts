import { apiRoute } from '../../utils/api'
import { z } from 'zod'
import { parseInput, fail } from '../../domain/errors'
import { requireViewer } from '../../utils/auth'
import { sendMail } from '../../repositories/accounts'
export default apiRoute(async event=>{
 const db=useDb(),{user}=requireViewer(event,db,2)
 const v=parseInput(z.object({host:z.string().trim().min(1).max(253).regex(/^[a-zA-Z0-9.-]+$/,'SMTP 主机格式无效'),port:z.coerce.number().int().min(1).max(65535),
   secure:z.boolean(),user:z.string().max(180).optional(),password:z.string().max(500).optional(),from:z.string().trim().max(300).min(1),verify:z.literal(true)}),await readBody(event))
 if(useRuntimeConfig().smtpUrl)return fail(409,'当前配置由环境变量托管')
 const previous=db.get<{value:string}>('SELECT value FROM configures WHERE name=?','smtp')?.value||'{}'
 let old:Record<string,unknown>={};try{old=JSON.parse(previous)}catch{}
 const merged={host:v.host,port:v.port,secure:v.secure,user:v.user??'',from:v.from,password:v.password||String(old.password??'')}
 db.run('INSERT INTO configures(name,introduce,value,isPublic) VALUES(?,?,?,0) ON CONFLICT(name) DO UPDATE SET value=?','smtp','发信配置',JSON.stringify(merged),JSON.stringify(merged))
 try{ if(!user.email||!user.email.includes('@'))fail(400,'请先在个人资料中填写有效的收件邮箱');await sendMail(db,user.email,'N0ts Blog · 发信测试','这是一封测试邮件，收到说明你的 SMTP 配置可以正常连接。') }
 catch{ if(previous==='{}')db.run('DELETE FROM configures WHERE name=?','smtp');else db.run('UPDATE configures SET value=? WHERE name=?',previous,'smtp');return fail(502,'SMTP 验证失败，已保留原来的配置') }
 return {verified:true,host:v.host,port:v.port,secure:v.secure,from:v.from,passwordConfigured:Boolean(merged.password),envOverride:false}
})
