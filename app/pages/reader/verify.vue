<script setup lang="ts">
const route=useRoute()
const result=reactive({message:'正在确认阅读权限…',error:'',done:false})
onMounted(async()=>{
 try{await apiRequest('/api/reader/key',{token:String(route.query.token??'')},'PUT');result.message='此浏览器的阅读权限已确认。请返回原文章输入密码，然后点击打开文章。';result.done=true}
 catch(e:any){result.error=e.message}
})
useSeoMeta({title:'确认阅读权限',robots:'noindex,nofollow'})
</script><template><div class="workspace" style="display:grid;place-items:center;padding:24px"><section class="panel" style="max-width:600px;padding:35px;width:100%"><h1 style="font-size:24px;margin:0 0 14px">阅读权限确认</h1><p class="muted" role="status">{{result.message}}</p><p v-if="result.error" class="notice error">{{result.error}}</p><NuxtLink class="btn" to="/">返回博客</NuxtLink></section></div></template>
