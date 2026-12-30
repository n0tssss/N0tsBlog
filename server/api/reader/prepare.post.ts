import { apiRoute } from '../../utils/api'
import { createCipheriv, randomBytes } from 'node:crypto'
import { fail, integer } from '../../domain/errors'
import { verifyOrigin,rateLimit,articleReaderSecret } from '../../utils/auth'
import { articleCompartmentKey } from '../../utils/security'
import { findReaderSession } from '../../repositories/reader-session'

export default apiRoute(async event => {
  verifyOrigin(event)
  const db=useDb(),session=findReaderSession(db,String(getCookie(event,'n0ts_reader')??'').replace(/^e:/,''))
  if(!session)fail(401,'请先验证邮箱','ARTICLE_LOCKED')
  rateLimit(event,db,'unlock-session',30,60*5)
  const input=await readBody(event),id=integer(input.articleId,'文章编号'),password=String(input.password??'')
  if(password.length>100) fail(400,'文章访问密码过长')
  const secret=articleReaderSecret(db,id,password)
  if(secret===undefined) fail(401,'文章密码错误或文章暂未公开','ARTICLE_LOCKED')
  if(!secret || !process.env.NUXT_BACKUP_SECRET) return {sealed:false}
  const key=articleCompartmentKey(secret,password)
  if(!key)return fail(503,'请先配置文章验证密钥')
  const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv)
  const html=db.get<{content:string}>('SELECT content FROM articles WHERE id=?',id)!.content
  const data=Buffer.concat([cipher.update(html,'utf8'),cipher.final()])
  return {sealed:true,contentKey:Buffer.concat([iv,data,cipher.getAuthTag()]).toString('base64url')}
})
