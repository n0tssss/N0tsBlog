import { apiRoute } from '../../utils/api'
import { requireViewer } from '../../utils/auth'
import { attachInitialPassword } from '../../repositories/accounts'
export default apiRoute(async event=>{
 const db=useDb();requireViewer(event,db,3,false)
 return await attachInitialPassword(db,event,await readBody(event))
})
