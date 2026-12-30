import { apiRoute } from '../../utils/api'
import { confirmChallenge } from '../../repositories/accounts'
export default apiRoute(async event=>{const q=getQuery(event);return confirmChallenge(useDb(),event,{email:String(q.email??''),token:String(q.token??'')},'code')})
