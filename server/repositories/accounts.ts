import type { DB } from '../database/connection'
import type { Viewer, Role } from '../domain/contracts'
import { fail } from '../domain/errors'
import { constantEqual, hashPassword, hashToken, inviteCode, inviteSubject, issueReaderKey, verifyPassword } from '../utils/security'
import { clientIp, rateLimit, createSession, revokeSession, verifyOrigin } from '../utils/auth'
import { escapeHtml } from '../utils/security'
import type { H3Event } from 'h3'
import { createTransport } from 'nodemailer'
import { randomBytes } from 'node:crypto'
import { siteOrigin } from '../utils/site'

type MailConfig = {host:string,port:number,secure:boolean,user:string,password:string,from:string}
export const smtpData=(db:DB):MailConfig|null=>{
  const config=useRuntimeConfig()
  let cfg:Partial<MailConfig>={}
  try {cfg=JSON.parse(db.get<{value:string}>('SELECT value FROM configures WHERE name=?','smtp')?.value||'{}') as Partial<MailConfig>}catch{}
  if(config.smtpUrl) {
    try{
      const u=new URL(config.smtpUrl); if(!['smtp:','smtps:'].includes(u.protocol)) return null
      return {host:u.hostname,port:Number(u.port)||(u.protocol==='smtps:'?465:587),secure:u.protocol==='smtps:'||u.searchParams.get('secure')==='true',
        user:decodeURIComponent(u.username),password:config.smtpPassword||decodeURIComponent(u.password),from:config.smtpFrom}
    }catch{return null}
  }
  if(!cfg.host||!cfg.from||!cfg.port)return null
  return {host:cfg.host,port:cfg.port,secure:cfg.secure!==false,user:cfg.user??'',password:cfg.password??'',from:cfg.from}
}
export async function sendMail(db:DB,to:string,subject:string,text:string) {
  const cfg=smtpData(db)
  if(!cfg) throw new Error('smtp-disabled')
  // Transport is short lived: no idle sockets, open connections or mail timers
  // survive the request that needs to send mail.
  const transport=createTransport({host:cfg.host,port:cfg.port,secure:cfg.secure,connectionTimeout:7000,greetingTimeout:6000,socketTimeout:10000,
    auth:cfg.user?{user:cfg.user,pass:cfg.password}:undefined,tls:{minVersion:'TLSv1.2',rejectUnauthorized:true},logger:false,debug:false})
  try{return await transport.sendMail({from:cfg.from,to,subject,text})}finally{transport.close()}
}
export function mailStatus(db:DB,_event?:unknown) {
  void _event
  const cfg=smtpData(db)
  return {enabled:Boolean(cfg),host:cfg?.host??'',port:cfg?.port??0,from:cfg?.from??'',passwordConfigured:Boolean(cfg?.password),envOverride:Boolean(useRuntimeConfig().smtpUrl)}
}
export function mailConfig(raw:unknown) {
  const v=raw as Partial<MailConfig>
  const parsedMail=z.object({host:z.string().min(1),port:z.coerce.number(),secure:z.boolean().optional(),user:z.string().optional(),password:z.string().optional(),from:z.string().min(1)}).safeParse(v);if(!parsedMail.success)return fail(400,'请检查发信配置');const d=parsedMail.data;return {host:d.host,port:d.port,secure:d.secure!==false,user:d.user??'',password:d.password??'',from:d.from}
}

export async function deliverChallenge(event:H3Event,db:DB,kind:'signup'|'code'|'proof',email:string,userId?:number) {
  email=email.trim().toLowerCase();rateLimit(event,db,'mail:'+kind,5,60*10)
  if(kind==='signup' && db.get('SELECT id FROM users WHERE email=?',email)) fail(409,'此邮箱已存在，请直接登录','DUPLICATE')
  const cfg=smtpData(db)
  if(!cfg) fail(503,'尚未配置 SMTP，请先由管理员配置发信或设置环境变量','MAIL_UNAVAILABLE')
  const proof=kind==='proof'||kind==='code'
  const {token,challenge}=issueReaderKey()
  const recipient=email
  const base=siteOrigin()
  const link=proof?`${base}/auth/verify?token=${token}`:`${base}/auth/verify?code=confirm&email=${encodeURIComponent(email)}`
  const name=db.get<{value:string}>('SELECT value FROM configures WHERE name=?','blogTitle')?.value||'N0ts Blog'
  try{
    await sendMail(db,recipient,`${name} · ${kind==='signup'?'确认你的邮箱':'邮箱验证与登录'}`,`你好：\n\n${challenge.code} 是你的验证码，30 分钟内有效。\n或在同一浏览器中打开：${link}\n\n如果这不是你发起的操作，直接忽略即可。\n${name}`)
  }catch{return false}
  db.run('INSERT INTO challenges(id,tokenHash,purpose,subject,userId,codeHash,expiresAt) VALUES(?,?,?,?,?,?,?)',
    challenge.id,challenge.tokenHash,kind,email,userId??null,hashToken(challenge.code),Date.now()+30*60*1000)
  return true
}
function waitlistedRecipient(email:string,userId?:number) {
  if(!email.endsWith('@example.invalid')) return email
  // Demo addresses are non-routable. A test sink can override the recipient.
  const sandbox=process.env.NUXT_TEST_SMTP_RECIPIENT
  if(sandbox) return sandbox
  return `login+${userId??0}@example.invalid`
}
export async function confirmChallenge(db:DB,event:H3Event, raw:unknown, kind:'signup'|'code') {
  verifyOrigin(event); rateLimit(event,db,'confirm',30,60)
  const value=raw as {email:string,token:string,password?:string,confirmPassword?:string,account?:string,nickName?:string}
  const email=String(value.email??'').trim().toLowerCase(), token=String(value.token??'').trim()
  if(!/^[A-Za-z0-9_-]{32,60}$/.test(token)) fail(400,'验证链接格式不正确，请复制邮件中的完整链接')
  const c=db.get<{id:string,purpose:string,subject:string,userId:number|null,codeHash:string,attempts:number}>('SELECT id,purpose,subject,userId,codeHash,attempts FROM challenges WHERE tokenHash=? AND expiresAt>?',hashToken(token),Date.now())
  if(!c||c.attempts>=5) return fail(400,'链接无效或已过期，请重新发送')
  // Challenge lookup is by opaque email token, not by a publicly predictable ID.
  if(c.purpose!==kind && !(c.purpose==='proof' && kind==='code')) fail(400,'此链接不适用于当前操作')
  if((kind==='signup' || value.email) && c.subject!==email) fail(400,'确认邮箱与接收邮箱不一致')
  // The email token is a bearer credential. Never return it as a password
  // or session. Signup only creates a hashed password for the verified inbox.
  if(c.purpose==='proof'||c.purpose==='code') {
    db.run('UPDATE challenges SET expiresAt=? WHERE id=?',Date.now(),c.id)
    if(c.purpose==='code' && c.userId && kind!=='code') {
      const user=db.get<{id:number}>('SELECT id FROM users WHERE id=? AND email=?',c.userId,c.subject)
      if(!user) return fail(400,'账户邮箱已变更，请重新验证')
      db.run('DELETE FROM challenges WHERE id=? AND tokenHash=?',c.id,hashToken(token))
      return {kind:'login',csrf:await createSession(event,db,user.id)}
    }
    if(kind==='code') {
      const approval=randomBytes(24).toString('base64url')
      db.run('INSERT INTO challenges(id,tokenHash,purpose,subject,userId,codeHash,expiresAt) VALUES(?,?,?,?,?,?,?)',
        randomBytes(16).toString('hex'),hashToken(token),'proof',c.subject,c.userId??null,hashToken(`comment:${approval}`),Date.now()+20*60_000)
      return {kind:'proof',email:c.subject,proof:approval}
    }
    return {kind:'proof',email:c.subject}
  }
  const password=String(value.password??'')
  const account=String(value.account??'').trim()
  const nick=String(value.nickName??account).trim()
  if(password!==value.confirmPassword||password.length<12||password.length>128) fail(400,'密码至少 12 位，且两次输入必须一致')
  if(!/^[\p{L}\p{N}_-]{2,32}$/u.test(account)||!nick||nick.length>60) fail(400,'账号须为 2–32 位中英文、数字或下划线；昵称不能为空')
  const userId=db.tx(()=>{
    if(db.get('SELECT id FROM users WHERE email=? OR account=?',c.subject,account)) fail(409,'账号或邮箱已被使用')
    const id=db.run('INSERT INTO users(account,password,nickName,email,roleId) VALUES(?,?,?,?,3)',account,hashPassword(password),nick,c.subject).lastId
    db.run('DELETE FROM challenges WHERE id=?',c.id)
    return id
  })
  return {kind:'signup',csrf:await createSession(event,db,userId)}
}

export async function localLogin(event:H3Event,db:DB,raw:unknown) {
  verifyOrigin(event);rateLimit(event,db,'login',8,60*5)
  const input=raw as {account?:string,email?:string,password?:string}
  const identity=(input.account||input.email||'').trim();const password=String(input.password??'')
  if(!identity||password.length>256) fail(400,'请填写账号和密码')
  const u=db.get<{id:number,password:string}>('SELECT id,password FROM users WHERE account=? OR email=? LIMIT 1',identity,identity)
  const checked=verifyPassword(password,u?.password||'!blank!')
  if(!checked.ok||!u) fail(401,'账号或密码错误','INVALID_CREDENTIALS')
  if(checked.needsUpgrade) {
    db.run('UPDATE users SET password=?,passwordVersion=passwordVersion+1 WHERE id=?',hashPassword(password),u.id)
    db.run('DELETE FROM sessions WHERE userId=?',u.id)
  }
  return {csrf:await createSession(event,db,u.id)}
}
export async function changePassword(db:DB,event:H3Event,raw:unknown) {
  const user=requireViewer(event,db)
  rateLimit(event,db,'password-change',5,60*10)
  const input=raw as {current:string,password:string,confirmPassword:string}
  if(String(input.password).length<12||String(input.password).length>128||input.password!==input.confirmPassword) fail(400,'新密码至少 12 位，且两次输入一致')
  const stored=db.get<{password:string}>('SELECT password FROM users WHERE id=?',user.user.id)!.password
  const checked=verifyPassword(String(input.current??''),stored);if(!checked.ok) fail(400,'当前密码不正确')
  db.tx(()=>{
    db.run('UPDATE users SET password=?,passwordVersion=passwordVersion+1 WHERE id=?',hashPassword(input.password),user.user.id)
    db.run('DELETE FROM sessions WHERE userId=?',user.user.id)
  })
  revokeSession(event,db)
  const csrf=await createSession(event,db,user.user.id)
  return {csrf}
}
export function signOut(event:H3Event,db:DB) { verifyOrigin(event);const session=requireViewer(event,db,3,false);verifyCsrf(event,session.csrf);revokeSession(event,db) }

export async function recoveryAction(db:DB,event:H3Event,raw:unknown,step:'mail'|'code'|'forgot') {
  verifyOrigin(event);rateLimit(event,db,'recovery:'+step,6,60*10)
  const input=raw as {email:string,code?:string, token?:string}
  const email=String(input.email??'').trim().toLowerCase()
  if(step==='mail') {
    const u=db.get<{id:number}>('SELECT id FROM users WHERE email=?',email)
    if(u) {
      const proof=await deliverChallenge(event,db,'code',email,u.id)
      if(!proof) fail(503,'邮件未能发送，请稍后再试或联系站长')
    }
    // Avoid account enumeration when an arbitrary address is submitted.
    return {sent:true}
  }
  if(step==='code') {
    const result=await confirmChallenge(db,event,{email,token:input.token},'code')
    if(result.kind==='login') return result
    if(result.kind!=='proof' || result.email!==email || !result.proof) fail(400,'邮箱确认无效')
    return {kind:'forgot',email,proof:result.proof}
  }
  const ch=db.get<{id:string,userId:number|null}>('SELECT id,userId FROM challenges WHERE codeHash=? AND purpose=? AND subject=? AND expiresAt>?',hashToken(String(input.token??'')),'proof',email,Date.now())
  if(!ch?.userId)return fail(400,'验证已过期')
  // New random password is shared once; the old password is invalid immediately.
  const temporary=randomBytes(18).toString('base64url')
  db.tx(()=>{
    db.run('UPDATE users SET password=?,passwordVersion=passwordVersion+1 WHERE id=? AND email=?',hashPassword(temporary),ch.userId,email)
    db.run('DELETE FROM sessions WHERE userId IN (SELECT id FROM users WHERE email=?)',email)
    db.run('DELETE FROM challenges WHERE id=?',ch.id)
  })
  if(!db.get('SELECT id FROM users WHERE email=?',email))fail(400,'邮箱确认无效')
  try{await sendMail(db,email,'密码已重置','新密码：'+temporary+'\n登录后请立即修改密码，旧会话已失效。')}
  catch{fail(503,'新密码邮件未能发送，请联系站点管理员手工重置')}
  return {sent:true}
}

export function readerProofAction(db:DB,event:H3Event,raw:unknown) {
  verifyOrigin(event);rateLimit(event,db,'reader-proof',15,60*10)
  const input=raw as {email?:string,token?:string}
  return confirmChallenge(db,event,{email:input.email??'',token:input.token??''},'code')
}

/** Local sample accounts use non-routable addresses. The optional local SMTP
 *  test sink receives redirected sample notices; real inboxes are untouched. */
async function exampleMailRecipient(db:DB,email:string,userId?:number){void db;return process.env.NUXT_TEST_SMTP_RECIPIENT||`login+${userId??0}@example.com`}

import { z } from 'zod'


export async function configReaderAccess(db:DB,event:H3Event,raw:Record<string,unknown>){
 const articleId=Number(raw.articleId);if(!Number.isSafeInteger(articleId)||articleId<=0)fail(400,'请输入文章编号')
 const password=String(raw.password??''),email=String(raw.email??'').trim().toLowerCase()
 if(password.length>100||!email||email.length>200)fail(400,'请检查发信邮箱')
 const token=String(getCookie(event,COOKIE)??'').replace(/^e:/,''),readerSession=(await import('./reader-session')).findReaderSession(db,token)
 if(!readerSession||readerSession.readerEmail!==email||readerSession.readerArticleId!==articleId)fail(401,'请先在当前浏览器完成邮箱验证')
 return (await import('./reader-session')).configReaderAccess(db,event,raw)
}

export async function attachInitialPassword(db:DB,event:H3Event,raw:Record<string,unknown>){
 const {user}=requireViewer(event,db,3,false)
 const u=db.get<{roleId:number}>('SELECT roleId FROM users WHERE id=?',user.id);if(u?.roleId!==0)return fail(403,'此入口仅用于待确认注册账号，原账号请修改密码')
 const password=String(raw?.password??''),proof=String(raw?.proof??'')
 if(password.length<12||password.length>128)return fail(400,'请使用至少 12 位的密码')
 const challenge=db.get<{id:string,purpose:string}>('SELECT id,purpose FROM challenges WHERE purpose=? AND codeHash=? AND subject=? AND expiresAt>?','proof',hashToken(proof),user.id,Date.now())
 if(!challenge)return fail(400,'邮箱校验无效或已过期')
 const stored=db.get<{password:string}>('SELECT password FROM users WHERE id=?',user.id)!.password
 const checked=verifyPassword(password,stored)
 if(!checked.ok)return fail(400,'请使用确认邮件中当时给出的临时密码')
 db.tx(()=>{
  if(db.run('DELETE FROM challenges WHERE id=?',challenge.id).changes!==1)fail(409,'验证码已使用')
  db.run('UPDATE users SET roleId=3,password=?,passwordVersion=passwordVersion+1 WHERE id=?',hashPassword(password),user.id)
  db.run('DELETE FROM sessions WHERE userId=?',user.id)
 })
 revokeSession(event,db)
 return {csrf:await createSession(event,db,user.id)}
}
