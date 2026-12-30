import { runtimeSecrets } from './workspace-start'
import { siteOrigin } from './site'
import { getCookie,setCookie,getRequestHeader,getRequestURL,getRequestIP,setResponseHeader } from 'h3'
import type { H3Event } from 'h3'
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { BlogError, fail } from '../domain/errors'
import { constantEqual, hashToken, readingSecret, secureEqual } from './security'
import { createDecipheriv } from 'node:crypto'
import { findReaderSession } from '../repositories/reader-session'
import type { Viewer, Role } from '../domain/contracts'
import type { DB } from '../database/connection'

export const COOKIE = 'n0ts_session'
export function clientIp(event: H3Event) {
  if (useRuntimeConfig().trustProxy) {
    const xff = getRequestHeader(event, 'x-forwarded-for')?.split(',')[0]?.trim()
    if (xff && /^[0-9a-fA-F:.]{2,45}$/.test(xff)) return xff
  }
  return getRequestIP(event) || 'unknown'
}
export function verifyOrigin(event: H3Event) {
  const origin = getRequestHeader(event, 'origin')
  const site = getRequestURL(event, { xForwardedHost: Boolean(useRuntimeConfig().trustProxy), xForwardedProto: Boolean(useRuntimeConfig().trustProxy) }).origin
  if (origin && origin !== site) fail(403, '请求来源无效，请刷新页面后重试', 'ORIGIN')
  if (['POST','PUT','DELETE','PATCH'].includes(event.method) && getRequestHeader(event, 'sec-fetch-site') === 'cross-site') fail(403, '禁止跨站写入', 'ORIGIN')
}
export function verifyCsrf(event: H3Event, csrf: string) {
  const supplied = getRequestHeader(event, 'x-blog-csrf') || ''
  if (!supplied || !constantEqual(supplied, csrf)) fail(403, '页面验证已失效，请刷新后重试', 'CSRF')
}
export function rateLimit(event: H3Event, db: DB, bucket: string, limit: number, seconds: number) {
  const now = Date.now()
  const key = `${bucket}:${hashToken(clientIp(event))}`
  const state = db.get<{ count: number; resetsAt: number }>('SELECT count,resetsAt FROM rate_limits WHERE key=?', key)
  if (state && state.resetsAt > now && state.count >= limit) {
    setResponseHeader(event, 'retry-after', Math.max(1, Math.ceil((state.resetsAt - now) / 1000)))
    fail(429, '操作有点频繁，请稍后再试', 'RATE_LIMIT')
  }
  db.run(`INSERT INTO rate_limits(key,count,resetsAt) VALUES(?,1,?)
    ON CONFLICT(key) DO UPDATE SET count=CASE WHEN resetsAt<=? THEN 1 ELSE count+1 END,resetsAt=CASE WHEN resetsAt<=? THEN excluded.resetsAt ELSE resetsAt END`,
    key, now + seconds * 1000, now, now)
}
const dummySecret = randomBytes(32).toString('hex')
export function createSession(event: H3Event, db: DB, userId: number): string {
  const prefix = randomBytes(24).toString('base64url')
  const validator = createHmac('sha256', dummySecret).update(prefix).digest('base64url')
  const token = `${prefix}.${validator}`
  const csrf = randomBytes(24).toString('base64url')
  const now = Date.now()
  db.run('DELETE FROM sessions WHERE expiresAt <= ?', now)
  db.run('INSERT INTO sessions(id,userId,csrf,createdAt,expiresAt) VALUES(?,?,?,?,?)', hashToken(token), userId, csrf, now, now + 28_800_000)
  setCookie(event, COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: getRequestURL(event).protocol === 'https:', path: '/', maxAge: 28_800 })
  return csrf
}
export function revokeSession(event: H3Event, db: DB) {
  const token = getCookie(event, COOKIE)
  if (token && /^[A-Za-z0-9_-]{32}\.[A-Za-z0-9_-]{43}$/.test(token)) db.run('DELETE FROM sessions WHERE id=?', hashToken(token))
  setCookie(event, COOKIE, '', { httpOnly: true, sameSite: 'lax', secure: getRequestURL(event).protocol === 'https:', path: '/', maxAge: 0 })
}
export function activeSession(event: H3Event, db: DB) {
 const token=getCookie(event,COOKIE),rows=db.all<{ userId:number;csrf:string;id:string;expiresAt:number;readerEmail:string|null;unlockKey:string|null }>('SELECT id,userId,csrf,expiresAt,readerEmail,unlockKey FROM sessions WHERE revoked=0 ORDER BY createdAt DESC LIMIT 500')
 const row=rows.find(s=>s.id===hashToken(token??'')&&s.expiresAt>Date.now())
 if(row?.userId){const user=db.get<{passwordVersion:number}>('SELECT passwordVersion FROM users WHERE id=?',row.userId);if(!user)return}
 return row&&(row.userId!==0||row.readerEmail)?row:undefined
}
export function optionalViewer(event: H3Event, db: DB): Viewer | undefined {
  const session = activeSession(event, db)
  if (!session) return
  const u = db.get<Viewer>('SELECT id,roleId AS role,account,nickName,email,passwordVersion FROM users WHERE id=?', session.userId)
  return u
}
export function requireViewer(event: H3Event, db: DB, role: Role = 3, csrf = true): { user: Viewer; csrf:string } {
  verifyOrigin(event)
  const session = activeSession(event, db)
  if (!session?.userId) throw new BlogError(401,'登录已失效，请重新登录','UNAUTHENTICATED')
  const user = db.get<Viewer>('SELECT id,roleId AS role,account,nickName,email,passwordVersion FROM users WHERE id=?', session.userId)
  if (!user) throw new BlogError(401,'登录已失效，请重新登录','UNAUTHENTICATED')
  const level = user.role===1 ? 1 : user.role===2 ? 2 : 3
  if (level > role) fail(403, '当前账号无权执行此操作', 'FORBIDDEN')
  if (csrf) verifyCsrf(event, session.csrf)
  return { user, csrf: session.csrf }
}
export function getPublicConfig(db: DB) {
  const rows = db.all<{ name: string; value: string }>('SELECT name,value FROM configures WHERE isPublic=1')
  return Object.fromEntries(rows.map(row => [row.name, row.value]))
}
export function publicConfigSafe(db: DB) {
  const result = getPublicConfig(db),footerCode=String(process.env.NUXT_FOOTER_CODE||'')
  for (const field of ['adminMail','adminQQ','adminLoveQQ','smtp','footerCode','backupSecret','smtpUrl','smtpPassword']) delete result[field]
  // Legacy footerCode can be an optional block of static markup. It is rendered
  // only in a dedicated CSP sandbox iframe, never unsafely injected in this page.
  if (!result.favicon) result.favicon = '/favicon.ico'
  if (!result.themeColor) result.themeColor = '#5fb4f1'
  return {config:result, links: { footerCode }, siteUrl: siteOrigin()}
}
export function articleReaderSecret(db:DB,id:number,password:string):string|null|undefined{
 const a=db.get<{password:string|null}>('SELECT password FROM articles WHERE id=? AND isDraft=0 AND COALESCE(publishedAt,createTime)<=?',id,new Date().toISOString())
 if(!a)return undefined
 return a.password?readingSecret(a.password)===a.password?password:undefined:''
}
export function readingAllowed(db:DB,id:number,_key:string,password:string,activeReader=''){
 const stored=articleReaderSecret(db,id,password)
 if(stored===undefined)return fail(404,'文章不存在或暂未公开','NOT_FOUND')
 if(!stored)return true
 const raw=activeReader?findReaderSession(db,activeReader):undefined
 if(!raw||raw.readerArticleId!==id||!raw.unlockKey)return fail(403,'请先验证邮箱并解锁文章','ARTICLE_LOCKED')
 const data=Buffer.from(raw.unlockKey,'base64url');if(data.length<31)return fail(403,'访问凭证已失效','ARTICLE_LOCKED')
 try{
  const secretKey=createHmac('sha256',readingSecret(`reader-grant:${raw.readerEmail}:${raw.readerArticleId}:${stored}`)).digest().subarray(0,32)
  const cipherKey=createDecipheriv('aes-256-gcm',secretKey,data.subarray(0,12));cipherKey.setAuthTag(data.subarray(-16))
  const val=Buffer.concat([cipherKey.update(data.subarray(12,-16)),cipherKey.final()]).toString('utf8')
  if(val!==`verified:${id}:${raw.readerEmail}`)return fail(403,'访问凭证无效','ARTICLE_LOCKED')
  return true
 }catch{return fail(403,'访问凭证无效或已过期','ARTICLE_LOCKED')}
}
