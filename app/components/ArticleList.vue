<script setup lang="ts">
// Public article list restored from the original N0tsBlogWeb articleListCom.vue.
// The original waterfall, list fallback, divider, marker, animation and pager are kept.
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
const props=defineProps<{title?:string,classifyAlias?:string,tagAlias?:string,order?:string,pageSize?:number}>()
const route=useRoute()
const q=computed(()=>String(route.query.s??props.title??'').trim())
const pageIndex=computed(()=>Math.max(1,Number(route.query.page)||1))
const listKey=()=>`article-list-view:${route.fullPath}:${props.classifyAlias??''}:${props.tagAlias??''}:${props.order??''}:${props.pageSize??10}:${q.value}:${pageIndex.value}`
const {data,error,status}=await useAsyncData(listKey,async()=>{
 try{return (await apiRequest<any>('/api/public/articles',{title:q.value,classifyAlias:props.classifyAlias,tagAlias:props.tagAlias,order:props.order,pageIndex:pageIndex.value,pageSize:props.pageSize??10},'GET'))??{rows:[],totalSize:0}}
 catch{return {rows:[],totalSize:0}}
},{default:()=>({rows:[] as any[],totalSize:0,totalPage:0,pageIndex:1,pageSize:props.pageSize??10})})
const safeData=computed(()=>({rows:[] as any[],totalSize:0,totalPage:0,pageIndex:1,pageSize:props.pageSize??10,...(data.value??{})}))
const articleRows=computed<any[]>(()=>Array.isArray(safeData.value.rows)?safeData.value.rows:[])
const articleWaterfall=computed(()=>[articleRows.value.filter((_:any,i:number)=>i%2===0),articleRows.value.filter((_:any,i:number)=>i%2===1)])
if(error.value&&import.meta.server)throw createError({statusCode:404,statusMessage:'文章列表暂不可用'})
function setPage(n:number){const query:Record<string,any>={...route.query};if(n<=1)delete query.page;else query.page=String(n);navigateTo({query})}
// Original scroll-animation behavior from utils/scrollAnimationUtil.ts: cards start
// at scale(0) and reveal when they enter the #__nuxt scroll viewport.
let scrollDom:HTMLElement|null=null
let frame=false
function checkDom(){
 frame=false
 if(!scrollDom)return
 const height=scrollDom.clientHeight
 document.querySelectorAll<HTMLElement>('#articleList .scroll-animation').forEach(el=>{
  const top=el.getBoundingClientRect().top,bottom=top+el.offsetHeight
  el.classList.toggle('scroll-animation-show',(top-height)*bottom<0)
 })
}
function requestCheck(){if(frame)return;frame=true;requestAnimationFrame(checkDom)}
onMounted(async()=>{await nextTick();scrollDom=document.querySelector<HTMLElement>('#__nuxt');checkDom();scrollDom?.addEventListener('scroll',requestCheck,{passive:true});window.addEventListener('resize',requestCheck)})
watch(articleRows,async()=>{await nextTick();requestCheck()})
onBeforeUnmount(()=>{scrollDom?.removeEventListener('scroll',requestCheck);window.removeEventListener('resize',requestCheck)})
</script>
<template>
 <div id="articleList">
  <div id="splitLine"></div>
  <p class="searchText" v-if="safeData && q">“<span style="color: red">{{q}}</span>” 的搜索结果共有：{{safeData.totalSize}} 个</p>
  <p class="searchText" v-else-if="safeData && props.classifyAlias&&articleRows.length">“{{articleRows[0].classifyName}}” 分类一共有 {{safeData.totalSize}} 篇文章</p>
  <p class="searchText" v-else-if="safeData && props.tagAlias">“{{articleRows[0]?.articleTags?.find((t:any)=>t.alias===props.tagAlias)?.name??props.tagAlias}}” 标签一共有 {{safeData.totalSize}} 篇文章</p>
  <div class="articleBox waterfall">
   <div v-for="(column,index1) in articleWaterfall" :key="index1">
    <NuxtLink v-for="(article,index) in column" :key="article.id??index" :to="'/' + article.id + '.html'" class="articleLink scroll-animation" data-article-link>
     <div><p class="title">{{article.title}}</p><div class="img" v-if="article.images?.length>0 && article.images[0]!=''"><img :src="article.images[0]" :alt="article.alt||article.images[0]" ></div><p class="introduction">{{article.introduction}}</p></div>
    </NuxtLink>
   </div>
  </div>
  <div class="articleBox articleRow">
   <NuxtLink v-for="(article,index) in articleRows" :key="article.id??index" :to="'/' + article.id + '.html'" class="articleLink scroll-animation" data-article-link>
    <div><div class="dot"></div><p class="title">{{article.title}}</p><div class="img" v-if="article.images?.length>0 && article.images[0]!=''"><img :src="article.images[0]" :alt="article.alt||article.images[0]" ></div><p class="introduction">{{article.introduction}}</p></div>
   </NuxtLink>
  </div>
  <p v-if="!articleRows.length && (q||props.classifyAlias||props.tagAlias)" class="public-empty">这里还没有文章。换个关键词，或者稍后再来看看。</p>
  <el-pagination v-if="safeData" background layout="prev, pager, next" :page-count="Math.max(1,safeData.totalPage)" :total="safeData.totalSize" :current-page="safeData.pageIndex" :page-size="safeData.pageSize" size="small" @current-change="setPage"/>
 </div>
</template>
<style scoped lang="less">@import "~/assets/css/legacy-article-list.less";</style>
