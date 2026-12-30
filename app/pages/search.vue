<script setup lang="ts">
// Original N0tsBlogWeb search: the real result list and its paginator.
definePageMeta({layout:'site'})
const route=useRoute()
const text=computed(()=>String(route.query.s??'').trim().slice(0,120))
useHead({meta:[{name:'robots',content:'noindex,follow'}]})
</script>
<template><div id="search"><ArticleList :title="text" :page-size="10"/></div></template>
