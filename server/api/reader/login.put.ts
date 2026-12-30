import { apiRoute } from '../../utils/api'
import { fail } from '../../domain/errors'
import { findReaderSession } from '../../repositories/reader-session'
export default apiRoute(async event=>{
 const db=useDb(),body=await readBody(event);verifyOrigin(event)
 const token=String(getCookie(event,'n0ts_reader')??'').replace(/^e:/,''),session=findReaderSession(db,token)
 if(!session)fail(401,'验证已失效，请重新验证邮箱')
 verifyCsrf(event,session.csrf)
 return {readerKey:session.csrf,readerEmail:session.readerEmail,articleId:session.readerArticleId}
})
