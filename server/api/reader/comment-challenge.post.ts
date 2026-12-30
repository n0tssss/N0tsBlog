import { apiRoute } from '../../utils/api'
import { prepareCommentProof } from '../../repositories/comments'
export default apiRoute(async event=>prepareCommentProof(event,await readBody(event)))
