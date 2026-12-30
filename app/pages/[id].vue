<script setup lang="ts">
definePageMeta({layout:'site'})
const route=useRoute();const id=decodeURIComponent(String(route.params.id)).replace(/\.html$/,'')
const router=useRouter()
function goBackToList(){
 // Return through the real page stack when the previous entry is a public
 // list; a cold deep link instead opens the homepage normally.
 const back=String(window.history.state?.back??'')
 if(/^\/(?:$|category\/|tag\/|search(?:\?|$)|archive(?:\?|$)|friend(?:\?|$))/.test(back)&&back!==route.fullPath)router.back()
 else navigateTo('/')
}
const preview=route.query.preview==='1'
const {data:article,error}=await useAsyncData(()=>'article:'+id,async()=>{
 const publicRead=async()=>{const r=await $fetch<any>('/api/public/articles/'+encodeURIComponent(id)).catch(()=>null);return r?.data??null}
 if(!preview)return publicRead()
 // Drafts are visible only to a signed-in editor. Ask the authenticated
 // endpoint first so an expected 404 from the public API is never emitted in
 // the browser, and return just a safe shell rather than the raw draft body.
 const draft=await apiRequest<any>('/api/manage/articles/'+encodeURIComponent(id),undefined,'GET').catch(()=>null)
 if(!draft)return null
 if(draft.isDraft)return {id:draft.id,title:draft.title,images:[],views:0,createTime:draft.createTime,updateTime:draft.updateTime,authorName:draft.authorName,seoTitle:'',seoDescription:'',hasPassword:true,preview:true}
 return publicRead()
},{watch:[()=>route.params.id]})
if(!article.value||error.value)throw createError({statusCode:404,statusMessage:'页面已跑路',fatal:true})
const image=article.value.images?.[0]
const runtime=useRuntimeConfig();const {data:site}=await useSite()
const canonical=`${String(site.value?.siteUrl||runtime.siteUrl||runtime.public.siteUrl).replace(/\/+$/,'')}/${article.value.id}.html`
useSeoMeta({title:article.value.seoTitle||article.value.title,description:article.value.seoDescription||article.value.introduction||article.value.title,ogTitle:article.value.seoTitle||article.value.title,ogDescription:article.value.seoDescription||article.value.introduction||'',ogImage:image,ogType:'article',articlePublishedTime:article.value.createTime,articleModifiedTime:article.value.updateTime,robots:article.value.hasPassword?'noindex,follow':'index,follow,max-image-preview:large'})
useHead({link:[()=>({rel:'canonical',href:canonical}),...(article.value.hasPassword?[]:[{rel:'stylesheet' as 'stylesheet',href:'https://cdn.bootcdn.net/ajax/libs/firacode/6.2.0/fira_code.min.css'}])],script:article.value.preview?[]:[{type:'application/ld+json' as const,innerHTML:JSON.stringify({'@context':'https://schema.org','@type':'BlogPosting',headline:article.value.title,description:article.value.introduction,datePublished:article.value.createTime,dateModified:article.value.updateTime,author:{'@type':'Person',name:article.value.authorName},mainEntityOfPage:canonical}).replace(/</g,'\u003c')}]})
onMounted(async()=>{
 if(!article.value||article.value.hasPassword||route.query.preview==='1')return
 const key='n0ts-view:'+String(article.value.id)
 try{if(Number(localStorage.getItem(key)||0)+22*3600_000<=Date.now()){const response=await fetch('/api/public/views?articleId='+String(article.value.id));if(response.ok){const r=await response.json();if(Number.isFinite(r?.views)){article.value.views=Number(r.views);localStorage.setItem(key,String(Date.now()))}}}}catch{}
})
</script>
<template>
 <div v-if="article" id="articleInfo" :class="{'has-article-back':!article.preview}">
  <button v-if="!article.preview" type="button" class="article-back" aria-label="返回文章列表" title="返回文章列表" @click="goBackToList"><span class="article-back-arrow" aria-hidden="true">←</span><span>返回列表</span></button>
  <div id="splitLine"/>
  <ArticleReader v-if="!article.preview" :key="article.id" :article="article"/>
  <div v-else id="notFound"><div class="dot"/><div id="title">{{article.title}}</div><div id="content"><p>这是从写作台打开的草稿预览，仅已登录作者可见。正文请回到写作台查看和编辑；发布后访客才能阅读。</p><NuxtLink :to="'/manage/articles/'+article.id">返回文章管理</NuxtLink></div></div>
 </div>
</template>
<style scoped lang="less">
.article-back{position:absolute;top:27px;right:25px;z-index:3;display:inline-flex;align-items:center;gap:6px;min-height:38px;padding:7px 14px 7px 12px;border:1px solid var(--theme-color);border-radius:20px;background:var(--theme-color);color:#fff;font:inherit;font-size:.88rem;font-weight:500;line-height:1.2;cursor:pointer;box-shadow:0 2px 6px var(--theme-color-shadow, rgba(95,180,241,.25));transition:all .2s ease-in-out}
.article-back:hover,.article-back:focus-visible{background:var(--background-color-1);color:var(--theme-color);box-shadow:0 3px 10px var(--theme-color-shadow, rgba(95,180,241,.32));outline:none}
.article-back:active{transform:scale(.96)}
.article-back-arrow{font-size:1.05rem;line-height:1;transition:transform .2s ease-in-out}
.article-back:hover .article-back-arrow{transform:translateX(-3px)}
#articleInfo.has-article-back :deep(#contentBox #title){padding-right:122px;box-sizing:border-box}
@media screen and (max-width:560px){.article-back{top:15px;right:14px;min-height:36px;padding:6px 11px 6px 9px;gap:4px;font-size:.84rem}#articleInfo.has-article-back :deep(#contentBox #title){padding-right:94px}}
</style>
