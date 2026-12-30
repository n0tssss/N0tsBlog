import { apiRoute } from '../../../utils/api'
import { requireViewer } from '../../../utils/auth'
import * as domain from '../../../repositories/manage'
export default apiRoute(event=>{
 const db=useDb()
 requireViewer(event,db,3,false)
 return {rows:domain.listCategories(db)}
})
