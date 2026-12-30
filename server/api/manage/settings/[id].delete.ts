import { apiRoute } from '../../../utils/api'
import { fail } from '../../../domain/errors'
export default apiRoute(()=>fail(405,'不支持通过此接口删除系统设置'))
