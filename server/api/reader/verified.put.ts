import { apiRoute } from '../../utils/api'
import { generateReaderChallenge } from '../../repositories/reader-session'
export default apiRoute(async event=>generateReaderChallenge(useDb(),event,await readBody(event)))
