import {apiRoute} from '../../utils/api'
import {getCurrentSession} from '../../utils/auth-session'
import {profile} from '../../repositories/manage'
export default apiRoute(event=>{
 const db=useDb(),session=getCurrentSession(event,db)
 if(!session?.userId)return null
 const viewer=db.get<any>('SELECT id,roleId AS role,account,nickName,email,headImage,url,introduce,registerTime FROM users WHERE id=?',session.userId)
 return viewer?{user:profile(db,{...viewer,passwordVersion:0}),csrf:session.csrf}:null
})
