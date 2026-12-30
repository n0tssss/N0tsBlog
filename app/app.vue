<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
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
const direction=useState<'forward'|'back'|'none'>('public-stack-direction',()=> 'none')
const scrollPositions=useState<Record<string,number>>('public-stack-scroll',()=>({}))
const stackEligible=ref(false)
const transitionName=computed(()=>{
 if(!isPublicRoute(route)||!stackEligible.value||direction.value==='none')return 'none'
 return direction.value==='back'?'stack-back':'stack-forward'
})
const transitionDuration=computed(()=>transitionName.value==='none'?0:420)
const transitionProps=computed(()=>({name:transitionName.value,css:transitionName.value!=='none',duration:transitionDuration.value,onLeave:onStackLeave,onEnter:onStackEnter}))
const pageKey=(r:any)=>r.fullPath
let leavingScroll=0
let enteringScroll=0
let heldUnderlayScroll:number|null=null
let navigationSerial=0
// Own trail of in-app history entries. Browser popstate may reach Vue Router's
// listener before ours, so direction is derived from which adjacent entry is
// being revisited instead of from listener order or history.state timing.
let routeTrail:string[]=[]
let trailIndex=0
function isPublicRoute(r:any){return publicRoutes.has(String(r?.name??''))}
function getScroller(){return import.meta.client?document.querySelector<HTMLElement>('#__nuxt'):null}
function classifyNavigation(to:any):{direction:'forward'|'back'|'none',restore:boolean}{
 const target=String(to.fullPath)
 if(routeTrail[trailIndex-1]===target){trailIndex--;return{direction:'back',restore:true}}
 if(routeTrail[trailIndex+1]===target){trailIndex++;return{direction:'forward',restore:true}}
 routeTrail=routeTrail.slice(0,trailIndex+1);routeTrail.push(target);trailIndex++;return{direction:'forward',restore:false}
}
function beforeResolve(to:any,from:any){
 const fromPublic=isPublicRoute(from),toPublic=isPublicRoute(to)
 const scroller=getScroller();leavingScroll=scroller?.scrollTop??0
 if(fromPublic)scrollPositions.value[from.fullPath]=leavingScroll
 stackEligible.value=fromPublic&&toPublic
 if(!toPublic){direction.value='none';enteringScroll=0;heldUnderlayScroll=null;return}
 const step=classifyNavigation(to)
 direction.value=step.direction
 // A newly pushed page opens at its top. Back/forward history traversal
 // restores the offset saved when that entry was last left.
 if(!step.restore)scrollPositions.value[to.fullPath]=0
 enteringScroll=Number(scrollPositions.value[to.fullPath]??0)
 navigationSerial++
 heldUnderlayScroll=step.direction==='forward'&&fromPublic?leavingScroll:null
 // Prepare the outgoing content root before its leave classes are painted:
 // it must keep showing the slice it had at its own document scroll offset.
 if(fromPublic&&step.direction==='back'){
  const leavingRoot=document.querySelector<HTMLElement>('.page-main>[id]')
  leavingRoot?.style.setProperty('--stack-shift-y',`${enteringScroll-leavingScroll}px`)
 }
}
function onOuterScroll(){
 // While a forward sheet is still sliding in, its opaque surface does not yet
 // cover the viewport. Keep the cached page underneath at its saved position.
 if(heldUnderlayScroll===null)return
 const scroller=getScroller()
 if(scroller&&Math.abs(scroller.scrollTop-heldUnderlayScroll)>0.5)scroller.scrollTop=heldUnderlayScroll
}
// Hooks run alongside Vue's CSS transition classes in public-stack.css.
function onStackLeave(el:Element){
 if(direction.value!=='back'||!stackEligible.value)return
 // Underlay is already the cached list at its saved offset. Compensate the
 // outgoing article's local Y position so it still shows its own saved slice.
 const sheet=el as HTMLElement
 sheet.style.setProperty('--stack-shift-y',`${enteringScroll-leavingScroll}px`)
 heldUnderlayScroll=enteringScroll
 const scroller=getScroller();if(scroller)scroller.scrollTop=enteringScroll
 const serial=navigationSerial
 window.setTimeout(()=>{if(serial===navigationSerial)heldUnderlayScroll=null},transitionDuration.value+220)
}
function onStackEnter(el:Element){
 const sheet=el as HTMLElement
 if(!stackEligible.value)return
 if(direction.value==='back'){
  // Previous page was restored from KeepAlive at its old document scroll.
  heldUnderlayScroll=enteringScroll
  const scroller=getScroller();if(scroller)scroller.scrollTop=enteringScroll
 }else if(direction.value==='forward'){
  // New article/category root is a stage-local absolute sheet. While the old
  // page still determines outer scroll, offset it vertically to the incoming
  // entry's own saved scroll so only the content column appears to slide.
  heldUnderlayScroll=leavingScroll
  sheet.style.setProperty('--stack-shift-y',`${leavingScroll-enteringScroll}px`)
  const serial=navigationSerial
  let arrived=false
  const finishArrival=()=>{
   if(arrived||serial!==navigationSerial)return
   arrived=true
   // Remove the temporary Y compensation and let the outdoor document scroll
   // move to this entry's offset as the sheet lands in normal flow. Snap the
   // vertical compensation instantly so it cannot animate back over the new
   // scroll offset, then release the hold for normal user scrolling.
   sheet.style.transition='none'
   sheet.style.setProperty('--stack-shift-y','0px')
   heldUnderlayScroll=null
   const scroller=getScroller();if(scroller)scroller.scrollTop=enteringScroll
   requestAnimationFrame(()=>{sheet.style.transition=''})
  }
  const waitForCover=()=>{
   if(arrived||serial!==navigationSerial)return
   const transform=getComputedStyle(sheet).transform
   // The enter class (with translateX(100%)) can be applied one frame after
   // this hook. Never mistake the normal-flow `transform:none` for arrival.
   if(transform==='none'){requestAnimationFrame(waitForCover);return}
   const offset=new DOMMatrixReadOnly(transform).m41
   if(Math.abs(offset)<0.5){finishArrival();return}
   requestAnimationFrame(waitForCover)
  }
  sheet.addEventListener('transitionend',finishArrival,{once:true})
  window.setTimeout(finishArrival,transitionDuration.value+80)
  requestAnimationFrame(waitForCover)
 }
}
onMounted(()=>{
 if(!import.meta.client)return
 if('scrollRestoration' in history)history.scrollRestoration='manual'
 // This application scrolls #__nuxt, not the window. All restoration is stack-aware.
 router.options.scrollBehavior=()=>false
 routeTrail=[String(route.fullPath)];trailIndex=0
 router.beforeEach((to,from)=>{beforeResolve(to,from);return true})
 document.querySelector('#__nuxt')?.addEventListener('scroll',onOuterScroll,{passive:true})
 const cached=localStorage.getItem('n0ts-blog-theme')||'light'
 theme.value=cached==='dark'?'dark':'light'
  document.documentElement.setAttribute('theme',theme.value)
})
onBeforeUnmount(()=>{document.querySelector('#__nuxt')?.removeEventListener('scroll',onOuterScroll)})
</script>
<template>
 <NuxtLayout>
  <!-- Native NuxtPage owns Suspense/RouteProvider caching; its own transition
       wrapper receives our direction props and public-only KeepAlive config. -->
  <NuxtPage :transition="transitionProps" :keepalive="publicKeepalive" :page-key="pageKey"/>
 </NuxtLayout>
</template>
