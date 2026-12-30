import { apiRoute } from '../utils/api'
import { fail, parseInput } from '../domain/errors'
import { requireViewer } from '../utils/auth'
import { useDb } from '../utils/db'
import { z } from 'zod'
import * as domain from '../repositories/manage'
export default apiRoute(async event=>{
 const db=useDb();const {user}=requireViewer(event,db)
 const value=parseInput(z.object({nickName:z.string().trim().min(1).max(60)}),await readBody(event))
 db.run('UPDATE users SET nickName=? WHERE id=?',value.nickName,user.id)
 domain.audit(db,event,'users.profile',{})
 return {updated:true}
})
