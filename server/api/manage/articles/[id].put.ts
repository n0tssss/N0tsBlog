import { apiRoute } from '../../../utils/api'
import { fail, integer, pageArgs, listPage, parseInput } from '../../../domain/errors'
import { requireViewer, verifyOrigin, optionalViewer } from '../../../utils/auth'
import { useDb, cachedPublic, invalidatePublic } from '../../../utils/db'
import * as domain from '../../../repositories/manage'
import * as publicRepo from '../../../repositories/public'
import * as accounts from '../../../repositories/accounts'
const { readBody } = (await import('h3'))

export default apiRoute(async event=>{const db=useDb(),id=getRouterParam(event,'id'),{user}=requireViewer(event,db);const saved=domain.saveArticle(db,user,await readBody(event),id);invalidatePublic();domain.audit(db,event,'articles.update',{id:Number(id)});return {id:saved}})
