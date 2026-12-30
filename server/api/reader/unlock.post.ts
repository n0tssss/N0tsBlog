import { apiRoute } from '../../utils/api'
import { fail, integer } from '../../domain/errors'
import { readingAllowed, verifyOrigin, rateLimit, activeSession } from '../../utils/auth'
import { publicConfigSecure } from '../../repositories/public'
import { findReaderSession } from '../../repositories/reader-session'
export default apiRoute(async event=>{
 const db=useDb(),input=await readBody(event),id=integer(input.articleId,'文章编号')
 verifyOrigin(event);rateLimit(event,db,'unlock',15,600)
 const s=findReaderSession(db,String(getCookie(event,'n0ts_reader')??'')),reader=String(input.readerKey??'')
 readingAllowed(db,id,reader,reader,s?.readerEmail??'')
 const a=publicConfigSecure(db,id,reader,String(input.contentKey??''))
 if(!a)fail(401,'访问校验已失效，请重新验证','ARTICLE_LOCKED')
 return a
})
