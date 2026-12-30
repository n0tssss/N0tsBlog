<script setup lang="ts">
// Public site frame recreated from the original N0tsBlogWeb app.vue / headerCom /
// sideBarCom / footerCom / sideMenuCom markup and component styles.
import { ApplicationMenu, DoubleUp, Down, Moon, Search, SettingThree } from '@icon-park/vue-next'
const props=defineProps<{config:Record<string,string>,menus?:any[],footer?:any[]}>()
const route=useRoute();const router=useRouter();const theme=useTheme()
const year=new Date().getFullYear()
const pageLoad=ref(false)
const headerShow=ref(true)
const mobileMenuShow=ref(false)
const mobileChildrenMenuShow=ref<Array<boolean>>([])
const searchText=ref('')
const elapsed=ref('')
let elapsedTimer:ReturnType<typeof setInterval>|undefined
let scrollTimer:ReturnType<typeof setTimeout>|null=null
function isLocalLink(url:string){return url?.[0]==='/'}
function searchGo(){router.push(`/search?s=${searchText.value}`)}
function switchTheme(){theme.value=theme.value==='light'?'dark':'light';document.documentElement.setAttribute('theme',theme.value);localStorage.setItem('n0ts-blog-theme',theme.value)}
function backToTop(){document.querySelector('#__nuxt')?.scrollTo({top:0,behavior:'smooth'})}
function clock(){const time=Date.now()-new Date('2017-12-16').getTime(),year=Math.floor(time/(1000*60*60*24*365)),day=Math.floor((time%(1000*60*60*24*365))/(1000*60*60*24)),hour=Math.floor((time%(1000*60*60*24))/(1000*60*60)),minute=Math.floor((time%(1000*60*60))/(1000*60)),second=Math.floor((time%(1000*60))/1000);elapsed.value=`本小站已残喘了${year}年${day}天${hour}小时${minute}分钟${second}秒啦！`}
onMounted(()=>{
 const cached=localStorage.getItem('n0ts-blog-theme')||'light';theme.value=cached==='dark'?'dark':'light';document.documentElement.setAttribute('theme',theme.value);localStorage.setItem('n0ts-blog-theme',theme.value)
 clock();elapsedTimer=setInterval(clock,1000)
 setTimeout(()=>{pageLoad.value=true},300)
 let scrollTop=0;const dom=document.querySelector('#__nuxt')
 dom?.addEventListener('scroll',()=>{if(scrollTimer)clearTimeout(scrollTimer);scrollTimer=setTimeout(()=>{const top=dom.scrollTop;headerShow.value=!(top>scrollTop&&top>200);scrollTop=top},10)})
})
onBeforeUnmount(()=>{if(elapsedTimer)clearInterval(elapsedTimer);if(scrollTimer)clearTimeout(scrollTimer)})
</script>
<template>
 <div class="public-layer">
  <div id="blank"></div>
  <div id="main" :class="{mainShow:pageLoad}">
  <div id="header" :class="{headerShow}">
   <div class="title"><h1><NuxtLink to="/">{{config.blogTitle||'N0ts Blog'}}</NuxtLink></h1><p>{{config.blogSubTitle}}</p></div>
   <div class="menus"><ul>
    <li v-for="(menu,index1) in props.menus" :key="index1" :class="{active:route.path==menu.url||menu.url==''}">
     <p v-if="menu.url==''" :aria-label="menu.name+'子菜单'">{{menu.name}}<Down/></p>
     <NuxtLink v-else-if="isLocalLink(menu.url)" :to="menu.url">{{menu.name}}</NuxtLink>
     <a v-else :href="menu.url" target="_blank" rel="noopener noreferrer">{{menu.name}}</a>
     <ul class="children" v-if="menu.children?.length">
      <li v-for="(item,index) in menu.children" :key="index"><NuxtLink v-if="isLocalLink(item.url)" :to="item.url">{{item.name}}</NuxtLink><a v-else :href="item.url" target="_blank" rel="noopener noreferrer">{{item.name}}</a></li>
     </ul>
    </li>
   </ul></div>
   <div class="mobile-menus">
    <ApplicationMenu theme="outline" size="24" aria-label="展开导航" @click="mobileMenuShow=!mobileMenuShow"/>
    <ul :class="{mobileMenuShow}">
     <li v-for="(menu,index1) in props.menus" :key="index1" :class="{active:route.path==menu.url||menu.url=='',hoverHide:menu.children?.length>0}">
      <p v-if="menu.url==''" @click="mobileChildrenMenuShow[index1]=!mobileChildrenMenuShow[index1]">{{menu.name}}<Down/></p>
      <NuxtLink v-else-if="isLocalLink(menu.url)" :to="menu.url">{{menu.name}}</NuxtLink>
      <a v-else :href="menu.url" target="_blank" rel="noopener noreferrer">{{menu.name}}</a>
      <ul class="children" v-if="menu.children?.length" :class="{'children-show':mobileChildrenMenuShow[index1]}">
       <li v-for="(item,index) in menu.children" :key="index"><NuxtLink v-if="isLocalLink(item.url)" :to="item.url">{{item.name}}</NuxtLink><a v-else :href="item.url" target="_blank" rel="noopener noreferrer">{{item.name}}</a></li>
      </ul>
     </li>
    </ul>
   </div>
  </div>
  <div id="nuxtPage">
   <div id="sidebar">
    <div class="tools search"><div class="content"><div class="search"><Search theme="outline" size="20"/><input type="text" placeholder="搜点什么.." v-model="searchText" @keyup.enter="searchGo()"/></div></div></div>
    <div id="me"><img :src="config.adminHead" :alt="config.adminName"><div class="adminDescription"><p class="adminName">{{config.adminName}}</p><p>{{config.adminDescription}}</p></div></div>
    <div class="tools"><p class="title">我的猪</p><div class="content">404 Not Found</div></div>
   </div>
   <div class="page-main"><slot/></div>
  </div>
   <div id="footer"><div><a v-if="config.beian&&config.beianLink" :href="config.beianLink" target="_blank" rel="noopener noreferrer">{{config.beian}}</a><p><NuxtLink to="/">{{config.blogTitle||'N0ts Blog'}}</NuxtLink> © {{year}}. All Rights Reserved.</p><p class="time">{{elapsed}}</p></div></div>
  </div>
  <div id="sideMenu">
   <div @click="switchTheme()"><p>切换主题</p><SettingThree v-if="theme==='light'" theme="outline" size="24"/><Moon v-else theme="outline" size="24"/></div>
   <div @click="backToTop()"><p>返回顶部</p><DoubleUp theme="outline" size="24"/></div>
  </div>
 </div>
</template>
<style scoped lang="less">@import "~/assets/css/legacy-chrome.less";</style>
