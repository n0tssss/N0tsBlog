import { apiRoute } from '../../../utils/api'
import { requireViewer } from '../../../utils/auth'
import * as domain from '../../../repositories/manage'
export default apiRoute(event=>{
 const db=useDb(),{user}=requireViewer(event,db,3,false)
 return domain.editorArticle(db,user,getRouterParam(event,'id'))
})
