<script setup lang="ts">
definePageMeta({layout:'site'})
const route=useRoute();const {data:categories}=await useCategories();const alias=computed(()=>String(route.params.id))
const category=computed(()=>categories.value.find((c:any)=>c.alias===alias.value))
if(import.meta.server&&!category.value)throw createError({statusCode:404,statusMessage:'分类暂未找到'})
useHead({title:category.value?'分类页面':'分类暂未找到',...(category.value?{}:{robots:'noindex'})})
</script>
<template><div id="category"><ArticleList v-if="category" :classify-alias="category.alias" :page-size="10"/><div v-else class="public-empty"><h2>还没有这个分类</h2><NuxtLink to="/">返回首页</NuxtLink></div></div></template>
