import { apiRoute, badId } from '../../utils/api'
import { fail, integer, pageArgs, listPage, parseInput } from '../../domain/errors'
import { requireViewer, verifyOrigin, optionalViewer, rateLimit } from '../../utils/auth'
import * as domain from '../../repositories/manage'
import * as accounts from '../../repositories/accounts'
import { useDb, cachedPublic, invalidatePublic } from '../../utils/db'

export default apiRoute(async event=>{const db=useDb();requireViewer(event,db,2);domain.updateFeatured(db,await readBody(event));return {updated:true}})
