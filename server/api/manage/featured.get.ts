import { apiRoute, badId } from '../../utils/api'
import { fail, integer, pageArgs, listPage, parseInput } from '../../domain/errors'
import { requireViewer, verifyOrigin, optionalViewer, rateLimit } from '../../utils/auth'
import * as domain from '../../repositories/manage'
import * as accounts from '../../repositories/accounts'
import { useDb, cachedPublic, invalidatePublic } from '../../utils/db'

export default apiRoute(event=>{const db=useDb();requireViewer(event,db,2,false);return {slots:db.all('SELECT slot,articleId,asset,shortHeading,badge,enabled FROM featured ORDER BY slot'),articles:db.all('SELECT id,title,isDraft,publishedAt,createTime,images FROM articles ORDER BY id DESC')}})
