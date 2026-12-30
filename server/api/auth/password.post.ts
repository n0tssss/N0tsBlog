import { apiRoute } from '../../utils/api'
import { changePassword } from '../../repositories/accounts'
export default apiRoute(async event=>changePassword(useDb(),event,await readBody(event)))
