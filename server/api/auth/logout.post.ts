import { apiRoute } from '../../utils/api'
import { signOut } from '../../repositories/accounts'
export default apiRoute(event=>{signOut(event,useDb());return {signedOut:true}})
