import { apiRoute } from '../../utils/api'
import { z } from 'zod'
import { parseInput } from '../../domain/errors'
import { activateCommentProof } from '../../repositories/comments'
export default apiRoute(async event=>activateCommentProof(parseInput(z.object({email:z.string().trim().email().transform(s=>s.toLowerCase()),token:z.string().trim().regex(/^\d{6}$/)}),await readBody(event)),event))
