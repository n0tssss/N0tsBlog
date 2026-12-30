import { apiRoute } from '../../utils/api'
import { recoveryAction } from '../../repositories/accounts'
export default apiRoute(async event=>recoveryAction(useDb(),event,await readBody(event),'code'))
