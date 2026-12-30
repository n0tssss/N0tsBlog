import { apiRoute } from '../../utils/api'
import { mailStatus } from '../../repositories/accounts'
import { requireViewer } from '../../utils/auth'
export default apiRoute(event=>{requireViewer(event,useDb(),3,false);return mailStatus(useDb())})
