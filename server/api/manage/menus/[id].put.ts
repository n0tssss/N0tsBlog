import { apiRoute, badId } from '../../../utils/api'
import { fail, integer, pageArgs, listPage, parseInput } from '../../../domain/errors'
import { requireViewer, verifyOrigin, optionalViewer, rateLimit } from '../../../utils/auth'
import * as domain from '../../../repositories/manage'
import * as accounts from '../../../repositories/accounts'
import { useDb, cachedPublic, invalidatePublic } from '../../../utils/db'

export default apiRoute(async event=>{const db=useDb();requireViewer(event,db,2);const id=integer(getRouterParam(event,'id'),'编号'),kind=getQuery(event).kind==='group'?'group':'menu';const r=domain.saveMenu(db,kind,{...await readBody(event),id});invalidatePublic();domain.audit(db,event,'menus.update',{kind,...r});return r})
