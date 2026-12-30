<script setup lang="ts">
import {formatArticleTime} from '~/utils/format-time'
definePageMeta({layout:'site'})
const {data}=await useAsyncData('archive',()=>apiRequest<any>('/api/public/articles',{pageSize:1000},'GET'))
const years=computed(()=>{const list:Record<string,any[]>={};for(const a of data.value?.rows??[]){const year=new Intl.DateTimeFormat('en-US',{year:'numeric',timeZone:'Asia/Shanghai'}).format(new Date(a.createTime));(list[year]??=[]).push(a)}return Object.entries(list).sort((a,b)=>+b[0]-+a[0])})
const {data:categories}=await useCategories();useSeoMeta({title:'文章归档',description:'按日期回看 N0ts Blog 的全部文章。'})
</script>
<template><section id="archivePage"><div id="contentBox"><div class="dot"/><h1 id="title">文章归档</h1><div class="archive-folders"><span>按月份收藏</span><NuxtLink v-for="c in categories" :key="c.id" :to="`/category/${c.alias}`">{{c.name}} <small>{{c.articleCount}}</small></NuxtLink></div><div v-if="data?.latest" id="content"><div v-for="[year,list] in years" :key="year" class="archive-year"><h2>{{year}}</h2><NuxtLink v-for="a in list" :key="a.id" :to="a.route" class="archive-post"><span>{{a.title}}</span><time :datetime="a.createTime">{{formatArticleTime(a.createTime)}}</time></NuxtLink></div><p v-if="!data?.rows.length">文章还在路上，精彩即将到来。</p></div></div></section></template>
<style lang="less">@import "~/assets/css/public-pages.less";</style>
