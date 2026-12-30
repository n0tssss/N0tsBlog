import { apiRoute, badId } from '../../utils/api'
import { fail, integer, pageArgs, listPage, parseInput } from '../../domain/errors'
import { requireViewer, verifyOrigin, optionalViewer, rateLimit } from '../../utils/auth'
import * as domain from '../../repositories/manage'
import * as accounts from '../../repositories/accounts'
import { useDb, cachedPublic, invalidatePublic } from '../../utils/db'

export default apiRoute(async event=>{const db=useDb(),input=await readBody(event);verifyOrigin(event);rateLimit(event,db,'reader-email',6,60*10);const email=String(input.email??'').trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+$/.test(email)||email.length>200)fail(400,'请输入有效的邮箱');return {sent:await accounts.deliverChallenge(event,db,'proof',email,optionalViewer(event,db)?.id)}})
