import { apiRoute } from '../../utils/api'
import { authenticateReader } from '../../repositories/reader-session'
export default apiRoute(async event=>authenticateReader(useDb(),event,await readBody(event)))
