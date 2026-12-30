import {apiRoute} from '../../utils/api'
import {verifyOrigin} from '../../utils/auth'
import {z} from 'zod'
import {parseInput} from '../../domain/errors'
import {deliverChallenge} from '../../repositories/accounts'
import {fail} from '../../domain/errors'
export default apiRoute(async event=>{
 const input=parseInput(z.object({email:z.string().trim().email(),purpose:z.enum(['proof','signup']).default('proof'),account:z.string().regex(/^[\p{L}\p{N}_-]{2,32}$/u).optional()}),await readBody(event));verifyOrigin(event)
 const db=useDb()
 if(input.purpose==='signup'&&(!input.account||db.get('SELECT id FROM users WHERE account=?',input.account)))return fail(409,'请填写有效账号，或改用一个尚未使用的账号')
 if(!await deliverChallenge(event,db,input.purpose,input.email))return fail(503,'邮件发送失败，请稍后再试','MAIL_UNAVAILABLE')
 return {sent:true}
})
