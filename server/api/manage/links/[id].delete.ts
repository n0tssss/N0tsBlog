import { apiRoute, badId } from '../../../utils/api'
import { fail, integer, pageArgs, listPage, parseInput } from '../../../domain/errors'
import { requireViewer, verifyOrigin, optionalViewer, rateLimit } from '../../../utils/auth'
import * as domain from '../../../repositories/manage'
import * as accounts from '../../../repositories/accounts'
import { useDb, cachedPublic, invalidatePublic } from '../../../utils/db'

export default apiRoute(event=>{const db=useDb();requireViewer(event,db,2);const id=integer(getRouterParam(event,'id'),'友链编号');if(!db.run('DELETE FROM links WHERE id=?',id).changes)fail(404,'友链不存在');domain.audit(db,event,'links.delete',{id});return {deleted:true}})
