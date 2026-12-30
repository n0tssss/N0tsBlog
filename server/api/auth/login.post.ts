import { apiRoute } from '../../utils/api'
import { localLogin } from '../../repositories/accounts'
export default apiRoute(async event=>localLogin(event,useDb(),await readBody(event)))
