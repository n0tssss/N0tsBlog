<script setup lang="ts">
const route=useRoute();const auth=useState<SessionInfo | null>('blog-session',()=>null)
const links=[
 {href:'/manage',icon:'grid',label:'工作台'},{href:'/manage/articles',icon:'doc',label:'文章管理'},
 {href:'/manage/comments',icon:'chat',label:'评论审核'},{href:'/manage/categories',icon:'tag',label:'分类与标签'},
 {href:'/manage/links',icon:'link',label:'友情链接'},{href:'/manage/menus',icon:'menu',label:'导航菜单'},
 {href:'/manage/settings',icon:'sliders',label:'站点设置'},{href:'/manage/profile',icon:'settings',label:'账号与安全'},
]
const titleMap:Record<string,string>={articles:'文章',new:'写作台',comments:'评论',categories:'分类与标签',links:'友情链接',menus:'导航菜单',settings:'站点设置',profile:'账号与安全'}
const tab=computed(()=>{const seg=route.path.split('/')[2]??'overview';return titleMap[seg]!==undefined?titleMap[seg]:'工作台'})
const nav = (a:typeof links[number])=>a.href==='/manage'?route.path==='/manage':route.path.startsWith(a.href)
</script>
<template>
 <div class="workspace shell">
  <aside class="rail" data-rail>
   <NuxtLink to="/manage" class="brand" aria-label="N0ts 写作台"><em>N</em><span>N0ts 写作台</span></NuxtLink>
   <div class="rail-caption">你的内容空间</div>
   <nav aria-label="后台导航"><NuxtLink v-for="link in links" :key="link.href" :to="link.href" :class="{selected:nav(link)}" :aria-current="nav(link)?'page':undefined"><UiIcon :name="link.icon"/><span>{{link.label}}</span><span v-if="link.href==='/manage/articles'" class="navcount">内容</span></NuxtLink></nav>
   <div class="rail-foot"><span class="dot"/> 只为认真记录而建<br><small>Nuxt 全栈 · 单程序</small></div>
  </aside>
  <main class="content">
   <header class="bar"><div class="crumb"><UiIcon name="grid"/><span>工作台</span><span>/</span><strong>{{tab}}</strong></div><div class="topactions"><NuxtLink to="/" target="_blank" rel="noopener"><span>查看博客</span><UiIcon name="external"/></NuxtLink><NuxtLink to="/manage/profile" class="who" aria-label="账号与安全"><img src="/avatars/n0ts.svg" alt=""><span>{{auth?.user?.nickName}}<small>{{roleLabel(auth?.user?.role??3)}}</small></span></NuxtLink></div></header>
   <slot/>
   <footer class="footer-note">N0ts Blog · 每一篇文章，都值得被认真保存。</footer>
  </main>
 </div>
</template>
<style lang="less">@import "~/assets/css/workspace.less";</style>
