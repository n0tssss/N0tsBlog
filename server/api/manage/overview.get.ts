import { apiRoute } from '../../utils/api'
import { fail, integer, pageArgs, listPage, parseInput } from '../../domain/errors'
import { requireViewer, verifyOrigin, optionalViewer } from '../../utils/auth'
import { useDb, cachedPublic, invalidatePublic } from '../../utils/db'
import * as domain from '../../repositories/manage'
import * as publicRepo from '../../repositories/public'
import * as accounts from '../../repositories/accounts'
import { siteOrigin } from '../../utils/site'
const { readBody } = (await import('h3'))

export default apiRoute(event=>{const db=useDb(),{user}=requireViewer(event,db,3,false);return {user,profile:domain.profile(db,user),stats:domain.dashboardStats(db,user),cache:cacheStats(),siteUrl:siteOrigin()}})
