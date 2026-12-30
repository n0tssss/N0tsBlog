import { randomBytes, createHmac, createCipheriv } from 'node:crypto'
import type { DB } from '../database/connection'
import type { H3Event } from 'h3'
import { fail, integer } from '../domain/errors'
import { hashToken, articleCompartmentKey, readingSecret, safeUrl } from '../utils/security'
import { articleReaderSecret, verifyOrigin, verifyCsrf, rateLimit } from '../utils/auth'
import { sendMail, smtpData } from './accounts'
import { useDb } from '../utils/db'
import { siteOrigin } from '../utils/site'

export const READER_COOKIE = 'n0ts_reader'
const key = (secret:string) => hashToken('n0ts-reader-session:'+secret)
export function findReaderSession(db:DB,secret:string) {
  if(!/^[a-f0-9]{64}$/.test(secret))return
  return db.get<{id:string,csrf:string,readerEmail:string,readerArticleId:number,unlockKey:string|null}>('SELECT id,csrf,readerEmail,readerArticleId,unlockKey FROM reader_sessions WHERE id=? AND expiresAt>?',key(secret),Date.now())
}
export function createArticleReaderSession(event:H3Event,raw:Record<string,any>) {
  const db=useDb(),email=String(raw.email??'').trim().toLowerCase()
  const reader=findReaderSession(db,String(getCookie(event,READER_COOKIE)??''))
  if(!reader||!email||reader.readerEmail!==email)return fail(401,'请先验证邮箱，再为这篇隐藏文章输入访问密码')
  const article=articleReaderSecret(db,reader.readerArticleId,String(raw.password??''))
  if(article===undefined)return fail(401,'文章访问密码错误或文章暂未公开')
  if(article)return fail(403,'请先完成邮箱验证后输入密码','EMAIL_PROOF')
  return {csrf:reader.csrf}
}
export async function generateReaderChallenge(db:DB,event:H3Event,raw:Record<string,any>) {
  verifyOrigin(event);rateLimit(event,db,'reader-key-mail',8,600)
  const id=integer(raw?.articleId,'文章编号'),email=String(raw?.email??'').trim().toLowerCase(),password=String(raw?.password??'')
  if(!/^[^\s@]+@[^\s@]+$/.test(email)||email.length>200)return fail(400,'请输入有效邮箱')
  if(password.length>100)return fail(400,'文章密码太长')
  const original=articleReaderSecret(db,id,password)
  if(original===undefined)return fail(401,'文章不存在、密码错误或暂未公开')
  if(!original)return fail(400,'公开文章不需要解锁')
  if(!smtpData(db))return fail(503,'尚未配置 SMTP，请联系站长')
  const secret=randomBytes(32).toString('base64url'),csrf=randomBytes(24).toString('base64url'),token=randomBytes(24).toString('base64url')
  const url=siteOrigin()
  try { await sendMail(db,email,'验证文章阅读权限 · N0ts Blog',`请在原来的浏览器打开下方链接确认你的邮箱，然后回到文章页输入访问密码。\n${url}/reader/verify?token=${token}\n密码不会通过邮件发送。`) }
  catch { return fail(503,'确认邮件暂未发送，请稍后重试') }
  db.run('DELETE FROM reader_sessions WHERE expiresAt<=?',Date.now())
  db.run('INSERT INTO reader_sessions(id,csrf,readerEmail,readerArticleId,expiresAt) VALUES(?,?,?,?,?)',key(secret),csrf,email,id,Date.now()+1400_000)
  db.run('INSERT INTO challenges(id,tokenHash,purpose,subject,userId,codeHash,expiresAt) VALUES(?,?,?,?,?,?,?)',token,hashToken(token),'reader',email,0,csrf,Date.now()+1800_000)
  setResponseHeader(event,'Set-Cookie',`${READER_COOKIE}=${secret}; Path=/; HttpOnly; SameSite=Lax; Max-Age=1800${getRequestURL(event).protocol==='https:'?'; Secure':''}`)
  return {sent:true}
}
export async function configReaderAccess(db:DB,event:H3Event,payload:Record<string,any>) {
  rateLimit(event,db,'reader-access',15,600)
  const reader=findReaderSession(db,key(String(payload.csrf??'')))
  if(!reader)return fail(401,'文章邮箱的验证已失效')
  const {articleId,email,password,nickName}=payload
  if(Number(articleId)!==reader.readerArticleId||String(email??'').trim().toLowerCase()!==reader.readerEmail)return fail(401,'请重新验证当前邮箱与文章')
  const typed=String(password??'')
  if(articleReaderSecret(db,reader.readerArticleId,typed)!==typed)return fail(401,'文章访问密码错误')
  if(!typed)return fail(400,'公开文章不需要解锁')
  if(articleReaderSecret(db,reader.readerArticleId,typed)===undefined)return fail(401,'文章访问密码错误')
  if(!typed)return fail(400,'公开文章不需要解锁')
  if(reader.unlockKey)return {verified:true}
  if(!smtpData(db))return fail(503,'尚未配置 SMTP 发信，请联系站长')
  if(!String(useRuntimeConfig().backupSecret||process.env.NUXT_BACKUP_SECRET||''))return fail(503,'请配置文章加密验证密钥')
  const grantKey=createHmac('sha256',readingSecret(`reader-grant:${reader.readerEmail}:${reader.readerArticleId}:${typed}`)).digest().subarray(0,32)
  const opaque=randomBytes(24).toString('base64url'),iv=randomBytes(12)
  const cipher=createCipheriv('aes-256-gcm',grantKey,iv)
  const encrypted=Buffer.concat([iv,cipher.update(`verified:${reader.readerArticleId}:${reader.readerEmail}`),cipher.final(),cipher.getAuthTag()]).toString('base64url')
  try {await sendMail(db,reader.readerEmail,'确认阅读权限 · N0ts Blog',`你好${String(nickName??'').slice(0,30)}：\n请在同一浏览器打开以下链接确认访问：\n${siteOrigin()}/reader/verify?token=${opaque}\n链接仅适用于当前文章和当前浏览器，不包含密码。`)}
  catch {return fail(503,'确认邮件暂未发送，请稍后重试')}
  db.run('INSERT INTO challenges(id,tokenHash,purpose,subject,userId,codeHash,expiresAt,payload) VALUES(?,?,?,?,?,?,?,?)',randomBytes(16).toString('hex'),hashToken(opaque),'reader-proof',reader.readerEmail,0,hashToken(`grant:${opaque}:${reader.csrf}`),Date.now()+1200_000,encrypted)
  return {sent:true}
}
export async function confirmReaderAccess(db:DB,event:H3Event,raw:Record<string,any>) {
  verifyOrigin(event);rateLimit(event,db,'reader-verify',15,600)
  const opaque=String(raw?.token??'')
  if(!/^[A-Za-z0-9_-]{24,72}$/.test(opaque))return fail(400,'验证链接格式无效')
  const c=db.get<{codeHash:string,payload:string|null}>('SELECT codeHash,payload FROM challenges WHERE tokenHash=? AND purpose=? AND expiresAt>?',hashToken(opaque),'reader-proof',Date.now())
  const reader=findReaderSession(db,String(getCookie(event,READER_COOKIE)??''))
  if(!c||!reader||c.codeHash!==hashToken(`grant:${opaque}:${reader.csrf}`)||!c.payload)return fail(400,'链接无效或与当前浏览器不匹配')
  const updated=db.run('UPDATE reader_sessions SET unlockKey=? WHERE id=? AND expiresAt>? AND unlockKey IS NULL',c.payload,reader.id,Date.now())
  if(!updated.changes)return fail(400,'链接已使用')
  db.run('UPDATE reader_sessions SET expiresAt=? WHERE id=? AND expiresAt>?',Date.now()+600_000,reader.id,Date.now())
  return {verified:true}
}

export async function authenticateReader(db:DB,event:H3Event,raw:Record<string,any>){
 const {articleId,email,password,nickName}=raw
 if(articleId!==undefined || email!==undefined || password!==undefined){
  if(raw.mode==='confirm')return configReaderAccess(db,event,raw)
  const csrf=createArticleReaderSession(event,raw)
  const reader=findReaderSession(db,key(csrf.csrf))
  if(reader?.unlockKey)return {csrf:csrf.csrf}
  return configReaderAccess(db,event,{...raw,csrf:csrf.csrf,nickName})
 }
 return confirmReaderAccess(db,event,raw)
}
