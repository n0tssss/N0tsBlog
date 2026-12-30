import { apiRoute } from '../../utils/api'
import { activeSession, verifyOrigin, verifyCsrf } from '../../utils/auth'
import { fail }  from '../../domain/errors'
export default apiRoute(async event=>{
 const db=useDb(),request=await readBody(event),session=activeSession(event,db)
 verifyOrigin(event);if(!session?.readerEmail)fail(401,'邮箱验证已过期');verifyCsrf(event,session?.csrf??'')
 const proof=db.get<{id:string}>('SELECT id FROM challenges WHERE purpose=? AND tokenHash=? AND subject=? AND expiresAt>?', 'proof',request.token,session.readerEmail,Date.now())
 if(!proof)fail(401,'验证凭证无效')
 return {tag:'reader-proof-verified',csrf:session?.csrf??'',email:session.readerEmail}
})
