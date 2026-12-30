<script setup lang="ts">
import workbenchAuth from '~/middleware/workbench-auth'
definePageMeta({layout:'workbench',middleware:workbenchAuth})
const {data}=await useAsyncData('workspace-overview',()=>apiRequest<any>('/api/manage/overview'))
if(!data.value?.user)throw createError({statusCode:401,statusMessage:'需要登录写作台',fatal:true})
const stats=computed(()=>data.value!.stats);const role=computed(()=>data.value!.user.role);
const days=ref<Array<{label:string,count:number}>>(['日','一','二','三','四','五','六'].map(label=>({label,count:0})))
const max=computed(()=>Math.max(3,...days.value.map(d=>d.count)))
useHead({title:'内容工作台 · 写作台'})
</script><template>
<div class="pagehead"><div><div class="eyebrow">GOOD DAY, {{data.user.nickName}}</div><h1>写点值得留下的。</h1><p>这里有一块安静的地方，留给你的想法、文章与读者的回声。</p></div><NuxtLink class="btn primary" to="/manage/articles/new"><UiIcon name="plus"/>写一篇文章</NuxtLink></div>
<div class="stats"><div class="stat teal"><span class="stat-label">已发布文章</span><strong>{{stats.published}}</strong><small>已发布文章，包含访问凭证保护的文章</small></div><div class="stat"><span class="stat-label">草稿箱</span><strong>{{stats.drafts}}</strong><small>未完成，也可以保存版本</small></div><div class="stat"><span class="stat-label">累计阅读</span><strong>{{stats.views.toLocaleString()}}</strong><small>访客与你的访问合计</small></div><div class="stat"><span class="stat-label">待审核评论</span><strong>{{stats.pending}}</strong><small><NuxtLink to="/manage/comments" style="text-decoration:none">去处理读者的回声 →</NuxtLink></small></div></div>
<section class="banner">
 <div class="eyebrow">A SMALL SPACE, FULL OF IDEAS</div>
 <h2>把灵感落在今天。</h2>
 <p>从一个标题开始，支持手动保存草稿、文章预览和历史版本。<br>不必急着发布，打磨好再与世界见面。</p>
 <NuxtLink class="link" to="/manage/articles/new">打开写作台 <UiIcon name="arrow"/></NuxtLink>
 <div class="seal"><UiIcon name="book"/></div>
</section>
<div class="split"><section class="panel"><div class="panel-head"><h2>最近编辑</h2><NuxtLink to="/manage/articles" class="btn small">全部文章 <UiIcon name="arrow"/></NuxtLink></div><ArticleTable :recent="true" :can-manage-content="role!==3"/></section>
<aside><section class="panel"><div class="panel-head"><h2>写作节奏</h2><small>尚无按日发布记录</small></div><div class="pad" style="padding-top:18px"><p class="muted" style="margin:5px 0 0">这里不推算阅读或发布数据。每篇认真完成的文章，都比数字更重要。</p></div></section>
<section class="panel"><div class="panel-head"><h2>站点健康</h2><span class="statusbadge green">运行中</span></div><div class="pad"><p class="muted" style="margin:0 0 13px">单程序全栈 · SQLite 持久化<br>资源缓存 {{data.cache.entries}} 项，禁用持久化页面缓存。</p><a class="btn small" :href="data.siteUrl" target="_blank" rel="noopener">访问博客首页 <UiIcon name="external"/></a></div></section></aside></div></template>
