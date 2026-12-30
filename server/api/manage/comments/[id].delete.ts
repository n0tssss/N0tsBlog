import { apiRoute, badId } from '../../../utils/api'
import { fail, integer, pageArgs, listPage, parseInput } from '../../../domain/errors'
import { requireViewer, verifyOrigin, optionalViewer, rateLimit } from '../../../utils/auth'
import * as domain from '../../../repositories/manage'
import * as accounts from '../../../repositories/accounts'
import { useDb, cachedPublic, invalidatePublic } from '../../../utils/db'

export default apiRoute(event=>{const db=useDb(),{user}=requireViewer(event,db),id=getRouterParam(event,'id');domain.deleteComment(db,user,id);invalidatePublic();domain.audit(db,event,'comments.delete',{id:Number(id)});return {deleted:true}})
