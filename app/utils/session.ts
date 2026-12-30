
export type SessionInfo={user:{id:number;role:number;account:string;nickName:string;email:string;headImage?:string};csrf:string}
type ApiReply<T>={code:number,msg:string,data:T,fields?:Record<string,string>,error?:string}
function unwrapReply<T>(reply:ApiReply<T>|null|undefined,ok:boolean,status:number,session:Ref<SessionInfo|null>):T{
 if(!ok||!reply||reply.code>=400){
  if(status===401||reply?.code===401)session.value=null
  throw Object.assign(new Error(reply?.msg||'网络连接失败，请检查后重试'),{fields:reply?.fields??{},code:reply?.error,status:reply?.code||status})
 }
 return reply.data
}
function replyError(e:any,session:Ref<SessionInfo|null>):Error{
 const status=e.statusCode??e.status??0
 if(status===401)session.value=null
 const reply=e.data?.data??e.data
 return Object.assign(new Error(reply?.msg||e.message||'网络连接失败，请检查后重试'),{fields:reply?.fields??e.fields??{},code:reply?.error||e.code,status})
}
/** Data requests preserving their actual HTTP method. SSR uses Nuxt's request-bound fetch; browser requests use native fetch, never the page router. */
function withQuery(url:string,query?:Record<string,any>):string{
 if(!query)return url
 const params=new URLSearchParams()
 for(const [key,value] of Object.entries(query)){
  if(value===undefined||value===null||value==='')continue
  params.append(key,String(value))
 }
 const text=params.toString()
 if(!text)return url
 return url+(url.includes('?')?'&':'?')+text
}
export async function apiRequest<T=any>(url:string,body?:unknown,httpMethod?:'GET'|'POST'|'PUT'|'DELETE'):Promise<T>{
 // Also accept the historical two-argument form apiRequest(url,'GET'),
 // where the method string was accidentally treated as a request body.
 const explicit=httpMethod??(typeof body==='string'&&['GET','POST','PUT','DELETE'].includes(body)?body as 'GET'|'POST'|'PUT'|'DELETE':undefined)
 const payload=explicit&&explicit===body?undefined:body
 const method=explicit??(payload===undefined?'GET':'POST')
 const session=useState<SessionInfo|null>('blog-session',()=>null)
 const query=method==='GET'&&payload&&typeof payload==='object'?payload as Record<string,any>:undefined
 if(import.meta.server){
  // useRequestFetch forwards cookies and event context without registering a
  // second, raw useFetch payload that could leak otherwise unrendered fields.
  try{
   const reply=await useRequestFetch()(url,{method,query,body:method==='GET'?undefined:payload as Record<string,any>,headers:method==='GET'?{}:{'x-blog-csrf':session.value?.csrf??''}} as any) as unknown as ApiReply<T>
   return unwrapReply<T>(reply,true,200,session)
  }catch(e:any){throw replyError(e,session)}
 }
 try{
  const response=await globalThis.fetch(method==='GET'?withQuery(url,query):url,{
   method,credentials:'same-origin',cache:'no-store',
   headers:{Accept:'application/json',...(method==='GET'?{}:{'Content-Type':'application/json','x-blog-csrf':session.value?.csrf??''})},
   body:method==='GET'?undefined:JSON.stringify(payload??{}),
  })
  let reply:ApiReply<T>|null=null
  try{reply=await response.json() as ApiReply<T>}catch{}
  return unwrapReply<T>(reply,response.ok,response.status,session)
 }catch(e:any){
  if(e.status&&e.code)throw replyError(e,session)
  if(e.name==='TypeError')throw Object.assign(new Error('网络连接失败，请检查后重试'),{fields:{},status:0})
  throw e
 }
}
export const roleLabel = (role:number) => ({1:'站长',2:'管理员',3:'作者'}[role]??'成员')
export const dateInput = (value:string|null|undefined)=>value?new Date(value).toISOString().slice(0,10):''
