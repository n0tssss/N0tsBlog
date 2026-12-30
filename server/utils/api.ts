import type { H3Event } from 'h3'
import { ZodError } from 'zod'
import { BlogError, fail } from '../domain/errors'
import { cachedPublic, invalidatePublic, useDb } from './db'
import { findReaderSession } from '../repositories/reader-session'
import { publicArticle, publicArticleLinks, publicArticles, publicComments, publicConfig, publicCategories } from '../repositories/public'
import { publicLinks, publicMenus } from '../repositories/manage'
import { getCookie,getQuery } from 'h3'
import { readingAllowed } from './auth'
import { READER_COOKIE } from '../repositories/reader-session'
const keyOfReader=(event:H3Event)=>String(getCookie(event,READER_COOKIE)??'')

export function apiHeaders(event: H3Event) {
  setResponseHeaders(event, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'DENY',
  })
}
export function badId(id: unknown) {
  if(!id || typeof id!=='string' || id.length>180 || !/^[a-zA-Z0-9_.-]+$/.test(id))return fail(400, '无效的资源编号')
  return id
}
export const apiRoute = <T>(handler: (event:H3Event)=>T|Promise<T>) => defineEventHandler(async original=>{
  const event=original
  apiHeaders(event);
    try{return {code:200,msg:'成功了哥',data:await handler(event)}}
  catch(error){
    if(error instanceof BlogError){
      setResponseStatus(event,error.status)
      return {code:error.status,msg:error.message,data:null,error:error.code,fields:error.fields}
    }
    if(error instanceof ZodError){
      setResponseStatus(event,400)
      const fields:Record<string,string>={}
      for(const issue of error.issues){const key=issue.path.join('.');if(key&&!fields[key])fields[key]=issue.message}
      return {code:400,msg:error.issues[0]?.message||'请检查参数',data:null,error:'VALIDATION',fields}
    }
    console.error(`[blog] ${event.method} ${event.path}`, error instanceof Error?error.message:'unexpected error')
    setResponseStatus(event,500)
    return {code:500,msg:'暂时没有完成操作，请稍后重试',data:null,error:'INTERNAL_ERROR'}
  }
})
export const publicArticleList = defineEventHandler(async event=>{
  apiHeaders(event);const db=useDb(),q=getQuery(event)
  const limits=Object.fromEntries(Object.entries(q).filter(([k])=>['pageIndex','pageSize','title','classifyAlias','tagAlias','order'].includes(k)))
  const data=await cachedPublic('publicList:'+JSON.stringify(Object.entries(limits).sort()),()=>publicArticles(db,limits))
  setResponseHeader(event,'Cache-Control','public, max-age=10, stale-while-revalidate=25')
  return {code:200,msg:'成功了哥',data}
})
export const publicOne = defineEventHandler(async event=>{
  apiHeaders(event);const id=badId(getRouterParam(event,'id')).replace(/\.html$/,'')
  const data=await cachedPublic(`article:${id}`,()=>publicArticle(useDb(),id))
  if(!data)return fail(404,'文章不存在或暂未公开','NOT_FOUND')
  setResponseHeader(event,'Cache-Control','public, max-age=15, stale-while-revalidate=45')
  return {code:200,msg:'成功了哥',data}
})
export const publicCommentsGet = defineEventHandler(async event=>{
 apiHeaders(event);setResponseHeader(event,'Cache-Control','no-store')
 const db=useDb(),q=getQuery(event),id=Number(q.articleId)
 if(!Number.isSafeInteger(id)||id<=0)return fail(400,'无效的文章编号')
 const article=publicArticle(db,String(id))
 if(!article)return fail(404,'文章不存在或暂未公开','NOT_FOUND')
 if(article?.hasPassword){
  const reader=findReaderSession(db,keyOfReader(event))
  if(!reader)return fail(403,'需要先验证阅读权限','ARTICLE_LOCKED')
  readingAllowed(db,id,String(q.readerKey??''),'',reader.readerEmail??'')
 }
 return {code:200,msg:'成功',data:publicComments(db,id,q)}
})
export const publicOptionalGet = defineEventHandler(async event=>{
  apiHeaders(event);setResponseHeader(event,'Cache-Control','public, max-age=15')
  const db=useDb(),kind=badId(getRouterParam(event,'id'))
  if(kind==='links')return {code:200,msg:'成功了哥',data:publicLinks(db)}
  if(kind==='menu-headers')return {code:200,msg:'成功了哥',data:publicMenus(db,String(getQuery(event).mark??'header'))}
  if(kind==='categories')return {code:200,msg:'成功了哥',data:publicCategories(db)}
  return fail(404,'接口不存在','NOT_FOUND')
})
export const publicSitemapList = defineEventHandler(async event=>{apiHeaders(event);return {code:200,msg:'成功了哥',data:publicArticleLinks(useDb())}})
export const publicSettings = defineEventHandler(async event=>{
  apiHeaders(event);return {code:200,msg:'成功了哥',data:publicConfig(useDb())}
})
