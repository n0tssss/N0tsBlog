import { apiRoute } from '../../utils/api'
import { fail } from '../../domain/errors'
import { requireViewer } from '../../utils/auth'
import { useDb } from '../../utils/db'
export default apiRoute(async event=>{
 const db=useDb();requireViewer(event,db,1,false)
 return fail(409,'快照恢复必须在停服后通过 scripts/restore.mjs 执行；在线校验请用 backup-verify','OFFLINE_RESTORE')
})
