export async function useAuth(){
 const session=useState<SessionInfo|null>('blog-session',()=>null)
 if(session.value?.user&&session.value.csrf)return session.value
 if(import.meta.client)session.value=await apiRequest<SessionInfo|null>('/api/auth/session',undefined,'GET').catch(()=>null)
 return session.value
}
