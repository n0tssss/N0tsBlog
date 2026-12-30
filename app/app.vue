<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { themeColorVars } from '~/utils/theme-color'
const route=useRoute(),router=useRouter()
const theme=useTheme()
const {data:site}=await useSite()
const config=computed<any>(()=>site.value?.config??{})
const baseTitle=computed(()=>`${config.value.blogTitle||'N0ts Blog'} - ${config.value.blogSubTitle||'把思考留给时间'}`)
const accentStyle=computed(()=>Object.entries(themeColorVars(config.value.themeColor)).map(([key,value])=>`${key}:${value}`).join(';'))
useHead({
 title:baseTitle,
 titleTemplate:t=>t&&t!==baseTitle.value?`${t} | ${baseTitle.value}`:baseTitle.value,
 htmlAttrs:{style:accentStyle},
 meta:[{name:'description',content:computed(()=>config.value.description||'记录代码、产品与生活里的灵感。')},{name:'keywords',content:computed(()=>config.value.keywords||'N0ts,个人博客,技术笔记')}],
 link:[{rel:'icon',type:'image/x-icon',href:computed(()=>config.value.favicon||'/favicon.ico')}],
})
// Names come from the public page SFCs; management/auth pages are never cached.
const publicRoutes=new Set(['index','id','category-id','tag-id','search','archive','friend'])
const publicKeepalive={include:['index','[id]','search','archive','friend'],max:16}
const scrollPositions=useState<Record<string,number>>('public-stack-scroll',()=>({}))
const pageKey=(r:any)=>r.fullPath
let enteringScroll=0
// Track our in-app history trail so Back/Forward know which saved scroll
// offset belongs to the entry being revisited, independent of listener order.
let routeTrail:string[]=[]
let trailIndex=0
function isPublicRoute(r:any){return publicRoutes.has(String(r?.name??''))}
function getScroller(){return import.meta.client?document.querySelector<HTMLElement>('#__nuxt'):null}
function classifyNavigation(to:any):{restore:boolean}{
 const target=String(to.fullPath)
 if(routeTrail[trailIndex-1]===target){trailIndex--;return{restore:true}}
 if(routeTrail[trailIndex+1]===target){trailIndex++;return{restore:true}}
 routeTrail=routeTrail.slice(0,trailIndex+1);routeTrail.push(target);trailIndex++;return{restore:false}
}
function beforeResolve(to:any,from:any){
 const fromPublic=isPublicRoute(from),toPublic=isPublicRoute(to)
 const scroller=getScroller();const leavingScroll=scroller?.scrollTop??0
 if(fromPublic)scrollPositions.value[from.fullPath]=leavingScroll
 if(!toPublic){enteringScroll=0;return}
 const step=classifyNavigation(to)
 // A new entry starts at the top; Back/Forward restores the offset that
 // history entry had when it was last left.
 if(!step.restore)scrollPositions.value[to.fullPath]=0
 enteringScroll=Number(scrollPositions.value[to.fullPath]??0)
}
let removeBeforeEach:(()=>void)|undefined
let removeAfterEach:(()=>void)|undefined
onMounted(()=>{
 if(!import.meta.client)return
 if('scrollRestoration' in history)history.scrollRestoration='manual'
 // The app scrolls #__nuxt, not the window. Restore each history entry once
 // the routed content has been rendered in place.
 router.options.scrollBehavior=()=>false
 routeTrail=[String(route.fullPath)];trailIndex=0
 removeBeforeEach=router.beforeEach((to,from)=>{beforeResolve(to,from);return true})
 removeAfterEach=router.afterEach(async()=>{
  if(!isPublicRoute(route))return
  await nextTick()
  const scroller=getScroller()
  if(scroller)scroller.scrollTop=enteringScroll
 })
 const cached=localStorage.getItem('n0ts-blog-theme')||'light'
 theme.value=cached==='dark'?'dark':'light'
 document.documentElement.setAttribute('theme',theme.value)
})
onBeforeUnmount(()=>{removeBeforeEach?.();removeAfterEach?.()})
</script>
<template>
 <NuxtLayout>
  <!-- Public pages keep only their DOM/scroll state. There is no route-level
       translate/overlay transition: chrome and content column stay stationary,
       and ArticleReader reveals its inner content in place. -->
  <NuxtPage :transition="{name:'none',css:false}" :keepalive="publicKeepalive" :page-key="pageKey"/>
 </NuxtLayout>
</template>
