import { apiRoute, badId } from '../../utils/api'
import { fail, integer, pageArgs, listPage, parseInput } from '../../domain/errors'
import { requireViewer, verifyOrigin, optionalViewer, rateLimit } from '../../utils/auth'
import * as domain from '../../repositories/manage'
import * as accounts from '../../repositories/accounts'
import { useDb, cachedPublic, invalidatePublic } from '../../utils/db'

export default apiRoute(event=>{const db=useDb();requireViewer(event,db,2,false);const q=getQuery(event),p=pageArgs(q.pageIndex,q.pageSize,50);const total=db.get<{n:number}>('SELECT count(*) AS n FROM logs')?.n??0;return listPage(db.all('SELECT id,method,className,fucntionName,uri,query,userId,createdTime FROM logs ORDER BY id DESC LIMIT ? OFFSET ?',p.size,p.offset),total,p.index,p.size)})
