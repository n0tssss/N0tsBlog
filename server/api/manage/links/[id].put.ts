import { apiRoute, badId } from '../../../utils/api'
import { fail, integer, pageArgs, listPage, parseInput } from '../../../domain/errors'
import { requireViewer, verifyOrigin, optionalViewer, rateLimit } from '../../../utils/auth'
import * as domain from '../../../repositories/manage'
import * as accounts from '../../../repositories/accounts'
import { useDb, cachedPublic, invalidatePublic } from '../../../utils/db'

export default apiRoute(async event=>{const db=useDb();requireViewer(event,db,2);const id=domain.saveLink(db,parseInput(domain.linkInput,await readBody(event)),getRouterParam(event,'id'));domain.audit(db,event,'links.update',{id});return {id}})
