<script setup lang="ts">
definePageMeta({layout:'site'})
const route=useRoute();useSeoMeta({title:`${route.params.id} · 标签`,description:`浏览标签 ${route.params.id} 下的文章。`})
</script>
<template><div id="tagPage"><ArticleList :tag-alias="String($route.params.id)" :page-size="10"/></div></template>
