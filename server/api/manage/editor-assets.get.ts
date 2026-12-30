import { apiRoute } from '../../utils/api'
import { fail, integer, pageArgs, listPage, parseInput } from '../../domain/errors'
import { requireViewer, verifyOrigin, optionalViewer } from '../../utils/auth'
import { useDb, cachedPublic, invalidatePublic } from '../../utils/db'
import * as domain from '../../repositories/manage'
import * as publicRepo from '../../repositories/public'
import * as accounts from '../../repositories/accounts'
const { readBody } = (await import('h3'))

export default apiRoute(event=>{const db=useDb();requireViewer(event,db,3,false);return {categories:domain.listCategories(db),tags:domain.listTags(db)}})
