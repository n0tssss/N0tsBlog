<script setup lang="ts">
import workbenchAuth from '~/middleware/workbench-auth'
definePageMeta({layout:'workbench',middleware:workbenchAuth})
useHead({title:'文章管理 · 写作台'})
</script><template><div class="pagehead"><div><div class="eyebrow">ARTICLES / 内容库</div><h1>文章管理</h1><p>写下的、想写的，都能在这里找到。每次保存都会留下可恢复的版本。</p></div><NuxtLink class="btn primary" to="/manage/articles/new"><UiIcon name="plus"/>新建文章</NuxtLink></div><ArticleTable/></template>
