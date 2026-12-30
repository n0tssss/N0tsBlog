/** Page guard for the writing room. API routes still enforce their own roles and CSRF. */
export default defineNuxtRouteMiddleware(async to=>{
 if(!to.path.startsWith('/manage'))return
 const session=useState<SessionInfo|null>('blog-session',()=>null)
 if(import.meta.server){
  // useFetch in apiRequest forwards the incoming cookie during SSR. Do not
  // redirect an authenticated browser just because client state isn't hydrated.
  const info=await apiRequest<SessionInfo|null>('/api/auth/session',undefined,'GET').catch(()=>null)
  if(info?.user&&info.csrf){session.value=info;return}
 }else{
  if(session.value?.user)return
  const info=await useAuth()
  if(info?.user)return
 }
 return navigateTo({path:'/auth/verify',query:to.fullPath!=='/manage'?{redirect:to.fullPath}:undefined})
})
