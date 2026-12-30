import { apiRoute } from '../../../utils/api'
import { fail, integer, pageArgs, listPage, parseInput } from '../../../domain/errors'
import { requireViewer, verifyOrigin, optionalViewer } from '../../../utils/auth'
import { useDb, cachedPublic, invalidatePublic } from '../../../utils/db'
import * as domain from '../../../repositories/manage'
import * as publicRepo from '../../../repositories/public'
import * as accounts from '../../../repositories/accounts'
const { readBody } = (await import('h3'))

export default apiRoute(event=>{const db=useDb(),id=getRouterParam(event,'id'),{user}=requireViewer(event,db);domain.removeArticles(db,user,[id]);invalidatePublic();domain.audit(db,event,'articles.delete',{id:Number(id)});return {deleted:1}})
