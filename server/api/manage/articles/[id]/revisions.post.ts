import { apiRoute } from '../../../../utils/api'
import { fail, integer, pageArgs, listPage, parseInput } from '../../../../domain/errors'
import { requireViewer, verifyOrigin, optionalViewer } from '../../../../utils/auth'
import { useDb, cachedPublic, invalidatePublic } from '../../../../utils/db'
import * as domain from '../../../../repositories/manage'
import * as publicRepo from '../../../../repositories/public'
import * as accounts from '../../../../repositories/accounts'
const { readBody } = (await import('h3'))

export default apiRoute(async event=>{const db=useDb(),{user}=requireViewer(event,db);const a=domain.restoreRevision(db,user,getRouterParam(event,'id'),(await readBody(event)).revisionId)!;invalidatePublic();domain.audit(db,event,'articles.restoreRevision',{id:a.id});return domain.editorArticle(db,user,a.id)})
