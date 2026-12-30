import { apiRoute, badId } from '../../utils/api'
import { fail, integer, pageArgs, listPage, parseInput } from '../../domain/errors'
import { requireViewer, verifyOrigin, optionalViewer, rateLimit } from '../../utils/auth'
import * as domain from '../../repositories/manage'
import * as accounts from '../../repositories/accounts'
import { useDb, cachedPublic, invalidatePublic } from '../../utils/db'

export default apiRoute(event=>{const db=useDb();return domain.managedComments(db,requireViewer(event,db,3,false).user,getQuery(event))})
