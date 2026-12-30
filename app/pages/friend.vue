<script setup lang="ts">
definePageMeta({layout:'site'})
const {data:links,error}=await useAsyncData('friends',()=>$fetch<any>('/api/public/links').then(r=>Array.isArray(r?.data)?r.data:Array.isArray(r)?r:[]),{default:()=>[]})
useSeoMeta({title:'友链',description:'在 N0ts Blog 相遇的好朋友们。'})
</script>
<template><section id="friendWall"><div id="contentBox"><div class="dot"/><h1 id="title">友情链接</h1><div v-if="error">友链暂时未能加载。</div><div id="links"><a v-for="item in links" :key="item.id" :href="item.url" :target="item.target==='_blank'?'_blank':'_self'" :rel="item.target==='_blank'?'noopener noreferrer':undefined"><div v-if="item.image"><img :src="item.image" :alt="item.name" width="60" height="60" loading="lazy"></div><div class="content"><div class="name">{{item.name}}</div><div class="desc">{{item.description}}</div></div></a></div><p v-if="!links.length&&!error">这里还留着几个位置，欢迎留言互换友链。</p></div></section></template>
<style lang="less">@import "~/assets/css/public-pages.less";</style>
