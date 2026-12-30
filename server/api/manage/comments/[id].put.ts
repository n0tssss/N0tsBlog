import { apiRoute, badId } from '../../../utils/api'
import { fail, integer, pageArgs, listPage, parseInput } from '../../../domain/errors'
import { requireViewer, verifyOrigin, optionalViewer, rateLimit } from '../../../utils/auth'
import * as domain from '../../../repositories/manage'
import * as accounts from '../../../repositories/accounts'
import { useDb, cachedPublic, invalidatePublic } from '../../../utils/db'

export default apiRoute(async event=>{const db=useDb(),{user}=requireViewer(event,db),id=getRouterParam(event,'id'),patch=await readBody(event);domain.setCommentModeration(db,user,id,patch);invalidatePublic();domain.audit(db,event,'comments.update',{id:Number(id),examine:patch?.examine,top:patch?.top});return {id:Number(id)}})
