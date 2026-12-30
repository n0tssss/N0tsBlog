<script setup lang="ts">
const route=useRoute()
const email=ref(String(route.query.email??'')),code=ref(String(route.query.code??''))
const result=reactive({message:'请输入确认邮件里的六位数字确认码。',error:'',done:false,loading:false})
async function submit(){
 result.error='';if(!email.value||!/^\d{6}$/.test(code.value)){result.error='请输入有效邮箱和六位数字确认码';return}
 result.loading=true
 try{
  await apiRequest('/api/reader/grant',{email:email.value.trim().toLowerCase(),token:code.value})
  result.message='邮箱已验证，请返回原来的文章页面继续填写并发送评论。';result.done=true
 }catch(e:any){result.error=e.message}finally{result.loading=false}
}
onMounted(()=>{if(route.query.email&&route.query.code)void submit()})
useSeoMeta({title:'确认评论邮箱',robots:'noindex,nofollow'})
</script><template><div class="workspace" style="display:grid;place-items:center;padding:24px"><section class="panel" style="max-width:540px;padding:35px;width:100%"><h1 style="font-size:24px;margin:0 0 14px">评论邮箱确认</h1><form v-if="!result.done" @submit.prevent="submit"><label class="field">接收确认邮件的邮箱<input type="email" v-model="email" placeholder="you@example.com" required></label><label class="field">六位数字确认码<input type="text" v-model="code" inputmode="numeric" pattern="[0-9]{6}" autocomplete="one-time-code" required></label><button class="btn primary" :disabled="result.loading">{{result.loading?'正在确认…':'确认这个邮箱'}}</button></form><p class="muted" role="status">{{result.message}}</p><p v-if="result.error" class="notice error">{{result.error}}</p><NuxtLink class="btn" to="/">返回博客</NuxtLink></section></div></template>
