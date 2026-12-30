import { apiRoute, badId } from '../../../utils/api'
import { fail } from '../../../domain/errors'
import { requireViewer } from '../../../utils/auth'
import * as domain from '../../../repositories/manage'
import { useDb, invalidatePublic } from '../../../utils/db'

export default apiRoute(async event=>{
  const db=useDb()
  requireViewer(event,db,2)
  const name=badId(getRouterParam(event,'id'))
  const patch=await readBody(event)
  let val=String(patch.value??'')
  if(val.length>100_000)fail(400,'配置值过长')
  if(name==='smtp')fail(400,'请使用发信配置面板')
  if(name==='themeColor'){
    if(!/^#[0-9a-fA-F]{6}$/.test(val.trim()))fail(400,'主题色需为 #RRGGBB 格式，例如 #5fb4f1')
    val=val.trim().toLowerCase()
  }
  const publicFlag=name==='themeColor'?1:(patch.isPublic===true?1:0)
  const existing=db.get<{introduce:string}>('SELECT introduce FROM configures WHERE name=?',name)
  if(existing)db.run('UPDATE configures SET value=?,isPublic=? WHERE name=?',val,publicFlag,name)
  else db.run('INSERT INTO configures(name,introduce,value,isPublic) VALUES(?,?,?,?)',name,name,val,publicFlag)
  invalidatePublic()
  domain.audit(db,event,'settings.update',{field:name})
  return {value:val,isPublic:publicFlag}
})
