<script setup lang="ts">
const route=useRoute()
const email=ref(String(route.query.email??''))
const state=reactive({loading:false,error:'',message:'',password:''})
async function setSession(csrf?:string){
 if(!csrf){state.error='浏览器尚未建立会话，请检查 Cookie 设置。';return}
 const info=await apiRequest<SessionInfo|null>('/api/auth/session',undefined,'GET').catch(()=>null)
 if(!info?.user||!info.csrf){state.error='无法确认登录状态，请重新登录。';return}
 useState<any>('blog-session',()=>null).value={csrf:info.csrf,user:info.user}
 const redirect=typeof route.query.redirect==='string'&&route.query.redirect.startsWith('/manage')?route.query.redirect:'/manage'
 await navigateTo(redirect)
}
onMounted(async()=>{
 const q=route.query
 if(q.token){
  state.loading=true
  try{
   const d=await apiRequest<any>('/api/auth/verify-mail',{email:email.value,token:q.token})
   if(d?.csrf)await setSession(d.csrf);else state.message='身份已确认。现在可以登录。'
  }catch(e:any){state.error=e.message}finally{state.loading=false}
 }
 if(q.allow&&q.article)await apiRequest('/api/reader/key',{articleId:Number(q.article),email:email.value,csrf:q.allow},'PUT').catch(e=>{state.error=e.message})
})
async function login(){state.error='';state.loading=true;try{const d=await apiRequest<{csrf:string}>('/api/auth/login',{account:email.value,password:state.password});await setSession(d.csrf)}catch(e:any){state.error=e.message}finally{state.loading=false}}
async function sendLogin(){state.error='';state.loading=true;const emailValue=email.value.trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+$/.test(emailValue)){state.error='请输入有效邮箱';state.loading=false;return}try{
 await apiRequest('/api/auth/email-code',{email:emailValue,purpose:'proof'})
 state.message='确认邮件已发送。请打开邮件内的验证链接；如已在此浏览器发起，也可直接返回验证。'
 }catch(e:any){state.error=e.message||'未能发送确认邮件'}finally{state.loading=false}}
useSeoMeta({title:'身份验证',robots:'noindex,nofollow'})
</script>
<template><div class="workspace"><div class="loginpage"><section class="login-welcome"><div class="eyebrow">N0TS · WRITING ROOM</div><h1>你的内容，<br>值得被认真保存。</h1><p>从这里进入写作台，记录每一个认真想过的瞬间。</p><div class="quote">慢一点写，清楚一点读。</div></section>
<section class="login-card"><div class="mark"><UiIcon name="book"/>N0ts 写作台</div><h2>{{route.query.token?'验证身份':'登录写作台'}}</h2><p class="lead">账号凭据仅用于当前站点。管理员账号写入只能通过服务器初始化完成。</p><div v-if="state.error" role="alert" class="notice error">{{state.error}}</div><div v-if="state.message" role="status" class="notice">{{state.message}}</div>
 <form v-if="!route.query.token" @submit.prevent="login"><label class="field" for="verify-mail">账号或邮箱<UiInput id="verify-mail" v-model="email" type="text" autocomplete="username" placeholder="输入账号或注册邮箱" required /></label><label class="field" for="verify-password">密码<UiInput id="verify-password" v-model="state.password" type="password" autocomplete="current-password" required placeholder="至少 12 位，兼容旧版密码" /></label><button type="submit" class="btn primary" :disabled="state.loading">登录写作台<UiIcon name="arrow"/></button><div class="muted" style="display:flex;justify-content:space-between;margin-top:15px"><button type="button" class="text-action" :disabled="state.loading" @click="sendLogin">发送登录 / 找回密码确认邮件</button></div></form>
 <p v-if="state.loading" class="muted" role="status">正在处理，请稍候…</p><NuxtLink to="/" class="btn" style="width:100%;margin-top:10px">返回博客首页</NuxtLink><div class="login-foot">首次部署与管理员初始化请查看部署说明。</div></section></div></div></template>
<style lang="less">@import "~/assets/css/workspace.less";
.text-action{border:0;background:transparent;color:var(--accent-strong);text-decoration:underline;padding:0;font-size:12px;}
</style>
