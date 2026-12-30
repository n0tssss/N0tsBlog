import type { H3Event } from 'h3'
import {getCookie,getRequestURL,setResponseHeader,getRequestHeader,readBody,getQuery,defineEventHandler} from 'h3'
import {verifyOrigin,rateLimit,clientIp} from '../utils/auth'
import {useDb} from '../utils/db'
import type { DB } from '../database/connection'
import {fail,parseInput} from '../domain/errors'
import {hashToken} from '../utils/security'
import {randomBytes} from 'node:crypto'
import {deliverChallenge,sendMail,smtpData} from './accounts'
import {publicArticle,publicViews as recordViews} from './public'
import {z} from 'zod'
export async function prepareCommentProof(event:H3Event,raw:unknown) {
 const input=raw as {email?:string,articleId?:number};verifyOrigin(event);rateLimit(event,useDb(),'comment-mail',4,600)
 const id=Number(input.articleId);if(!Number.isSafeInteger(id)||id<=0||!publicArticle(useDb(),String(id)))return fail(404,'文章不存在或暂未公开')
 const email=String(input.email??'').trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+$/.test(email)||email.length>200)return fail(400,'请填写有效邮箱')
 if(!smtpData(useDb()))return fail(503,'评论发信尚未配置，请联系站长','MAIL_UNAVAILABLE')
 if(!await deliverChallenge(event,useDb(),'code',email))return fail(503,'确认码未能发送，请稍后再试','MAIL_UNAVAILABLE')
 return {sent:true,expiresAt:Date.now()+10*60*1000}
}
export function activateCommentProof(raw:unknown,event:any=useEvent()) {
 const db=useDb(),input=raw as {token:string,email:string}
 verifyOrigin(event);rateLimit(event,db,'comment-activation',30,600)
 const claimEmail=String(input.email??'').trim().toLowerCase(),normalized=String(input.token??'').trim()
 if(!claimEmail.includes('@')||claimEmail.length>200||!/^\d{6}$/.test(normalized))return fail(400,'请检查邮箱与六位确认码')
 const digest=hashToken(normalized)
 const c=db.all<{id:string,codeHash:string,purpose:string,subject:string,expiresAt:number}>('SELECT id,codeHash,purpose,subject,expiresAt FROM challenges WHERE codeHash=?',digest).find(row=>row.codeHash===digest&&row.purpose==='code'&&row.subject===claimEmail)
 if(!c||Date.now()>Number(c.expiresAt))return fail(400,'确认码无效、已过期或已使用')
 if(!db.run('DELETE FROM challenges WHERE id=?',c.id).changes)return fail(400,'确认码已使用')
 const grant=randomBytes(32).toString('base64url'),expiresAt=Date.now()+1200_000
 db.run('INSERT INTO challenges(id,tokenHash,purpose,subject,codeHash,expiresAt) VALUES(?,?,?,?,?,?)',randomBytes(16).toString('hex'),hashToken(grant),'comment-approved',claimEmail,c.codeHash,expiresAt)
 setResponseHeader(event,'Set-Cookie',`n0ts_reader=${grant}; Path=/; HttpOnly; SameSite=Lax; Max-Age=1200${getRequestURL(event).protocol==='https:'?'; Secure':''}`);
 return {verified:true,email:claimEmail,expiresAt}
}
export async function postPublicComment(db:DB,event:H3Event,raw:unknown) {
 verifyOrigin(event);rateLimit(event,db,'comment-post',10,180)
 const input=parseInput(z.object({
  articleId:z.coerce.number().int().positive(),commentId:z.coerce.number().int().min(0).optional(),
  content:z.string().trim().min(1,'请填写评论内容').max(4000,'评论最多 4000 字'),
  nickName:z.string().trim().min(1,'请填写昵称').max(60,'昵称过长'),
  email:z.string().trim().email('邮箱格式无效').max(200),
  url:z.union([z.literal(''),z.string().trim().max(400).url('请填写完整的 http(s) 网站地址').refine(u=>/^https?:\/\//.test(u),'网站链接需以 http(s) 开头')]).optional(),
  guest:z.string().regex(/^[A-Za-z0-9_-]{43}$/).optional(),readerKey:z.string().max(200).optional(),password:z.string().max(100).optional()
 }),raw)
 const email=input.email.toLowerCase(),nickName=input.nickName,url=input.url??''
 const a=publicArticle(db,String(input.articleId))
 if(!a)return fail(404,'文章不存在或暂未公开')
 if(a.hasPassword)return fail(403,'私人文章暂不支持直接提交评论','ARTICLE_LOCKED')
 if(input.commentId) {
  const parent=db.get<{articleId:number,commentId:number,examine:number}>('SELECT articleId,commentId,examine FROM comments WHERE id=?',input.commentId)
  if(!parent||parent.articleId!==input.articleId||!parent.examine)return fail(400,'要回复的评论不存在或暂未公开')
  if(parent.commentId&&!db.get('SELECT id FROM comments WHERE id=? AND examine=1',parent.commentId))return fail(400,'父评论不可用')
 }
 if(!smtpData(db))return fail(503,'评论发信尚未配置，请联系站长','MAIL_UNAVAILABLE')
 const proof=String(input.guest??''),readerSecret=String(getCookie(event,'n0ts_reader')??'')
 const verified=Boolean(proof)&&proof===readerSecret&&Boolean(db.get('SELECT id FROM challenges WHERE purpose=? AND tokenHash=? AND subject=? AND expiresAt>?','comment-approved',hashToken(readerSecret),email,Date.now()))
 if(!verified)return fail(403,'请先验证邮箱，再发送评论','EMAIL_PROOF')
 const approved=Boolean(db.get('SELECT id FROM comments WHERE email=? AND nickName=? AND url=? AND email<>? AND examine=1 LIMIT 1',email,nickName,url,''))
 const thread=db.get<{root:number}>(`WITH RECURSIVE parent(id,commentId) AS (SELECT id,commentId FROM comments WHERE id=? UNION ALL SELECT c.id,c.commentId FROM comments c JOIN parent ON c.id=parent.commentId) SELECT id AS root FROM parent WHERE commentId=0 LIMIT 1`,input.commentId||0)
 const root=thread?.root??0
 const id=db.run('INSERT INTO comments(articleId,commentId,content,userId,nickName,email,url,ip,agent,examine) VALUES(?,?,?,?,?,?,?,?,?,?)',input.articleId,root,input.content,null,nickName,email,url,clientIp(event),getRequestHeader(event,'user-agent')?.slice(0,250)??'',approved?1:0).lastId
 const owner=db.get<{email:string,title:string}>('SELECT u.email,a.title FROM users u JOIN articles a ON a.author=u.id WHERE a.id=?',input.articleId)
 if(owner?.email)void sendMail(db,owner.email,`《${owner.title}》有新评论`,`${nickName}：${input.content}\n请到写作台审核。`).catch(()=>{})
 return {id,examine:approved?1:0,pending:!approved}
}

// Explicit API handlers for the public reader and reading counter.
export const readerVerification=defineEventHandler(async event=>prepareCommentProof(event,await readBody(event)))
export const readerConfirm=defineEventHandler(async event=>activateCommentProof(await readBody(event),event))
export const readerComment=defineEventHandler(async event=>postPublicComment(useDb(),event,await readBody(event)))
export const publicViews=defineEventHandler(async event=>{
 if(event.method==='PUT'){
  const {articleId,expected}=await readBody(event) as {articleId?:unknown,expected?:unknown}
  if(!Number.isSafeInteger(articleId)||!Number.isSafeInteger(expected))return fail(400,'无效的阅读计数')
  const db=useDb(),id=Number(articleId),value=Number(expected)+1
  if(value>1_000_000_000)return fail(400,'阅读计数超过上限')
  db.run('UPDATE articles SET views=? WHERE id=? AND views=? AND isDraft=0',value,id,Number(expected))
  return {views:Number(db.get<{views:number}>('SELECT views FROM articles WHERE id=? AND isDraft=0',id)?.views??0)}
 }
 const input=event.method==='POST'?await readBody(event):getQuery(event)
 const db=useDb()
 if(event.method==='POST')recordViews(db,Number(input?.articleId))
 const article=publicArticle(db,String(input?.articleId))
 if(!article||article.hasPassword)return fail(404,'文章不存在或暂未公开')
 return {views:Number(db.get<{views:number}>('SELECT views FROM articles WHERE id=?',article.id)?.views??0)}
})
