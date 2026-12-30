<script lang="ts">
// Decorate server-sanitized DOM. Full highlight.js runs in a local module
// instance, avoiding cross-bundle CJS helpers and page CSS leakage.
export async function applyArticleSyntax(root:HTMLElement){
 const blocks=[...root.querySelectorAll<HTMLElement>('pre > code')]
 if(!blocks.length)return
 const frame=document.createElement('iframe');frame.hidden=true;frame.style.display='none';frame.setAttribute('aria-hidden','true');frame.title='Article syntax renderer'
 document.body.appendChild(frame)
 try{
  const sandbox=frame.contentDocument;if(!sandbox)return
  const target=sandbox.createElement('div');target.innerHTML=root.innerHTML;sandbox.body.appendChild(target)
  const {default:Highlighter}=await import('highlight.js/lib/core')
  const languages:Record<string,()=>Promise<any>>={
   javascript:()=>import('highlight.js/lib/languages/javascript').then(m=>m.default),
   typescript:()=>import('highlight.js/lib/languages/typescript').then(m=>m.default),
   ts:()=>import('highlight.js/lib/languages/typescript').then(m=>m.default),
   json:()=>import('highlight.js/lib/languages/json').then(m=>m.default),
   xml:()=>import('highlight.js/lib/languages/xml').then(m=>m.default),
   html:()=>import('highlight.js/lib/languages/xml').then(m=>m.default),
   css:()=>import('highlight.js/lib/languages/css').then(m=>m.default),
   bash:()=>import('highlight.js/lib/languages/bash').then(m=>m.default),
   sql:()=>import('highlight.js/lib/languages/sql').then(m=>m.default),
   python:()=>import('highlight.js/lib/languages/python').then(m=>m.default),
  }
  const lib=(Highlighter as any).default??Highlighter
  for(const name of ['javascript','typescript','ts','json','xml','html','css','bash','sql','python'])lib.registerLanguage(name,await languages[name]!())
  for(const code of target.querySelectorAll<HTMLElement>('pre > code')){
   const source=code.textContent??'';const lang=[...code.classList].find(c=>c.startsWith('language-'))?.slice(9)??''
   try{
    const result=lang&&Object.hasOwn(languages,lang)?lib.highlight(source,{language:lang,ignoreIllegals:true}):lib.highlightAuto(source,['javascript','typescript','json','xml','bash','css','sql','python'])
    code.innerHTML='<ol><li>'+result.value.replace(/\n/g,'\n</li><li>')+'\n</li></ol>';code.classList.add('hljs')
   }catch{ /* Unsupported language remains readable. */ }
  }
  root.innerHTML=target.innerHTML
 }finally{frame.remove()}
}
</script>
<script setup lang="ts">
// Article body, friend links, comment form and threaded list: original N0tsBlogWeb
// pages/[id].vue markup and classes, backed by the new SQLite service.
import { ref, reactive, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { Comment } from '@icon-park/vue-next'
import md5 from 'md5'
import { apiRequest } from '~/utils/session'
const props=defineProps<{article:any}>()
const content=ref<HTMLElement>()
const replyData=reactive({articleId:props.article.id,commentId:0,replyData:{} as any,content:'',email:'',nickName:'',password:'',url:''})
const replyRule=reactive({content:{tip:'请填写评论内容',trigger:false},email:{tip:'请填写邮箱',trigger:false},nickName:{tip:'请填写昵称',trigger:false}})
const state=reactive({comments:[] as any[],totalSize:0,totalPage:0,pageIndex:1,ready:false,error:'',status:'',submitting:false,code:'',pending:{email:''}})
let viewer:any
const year=new Date().getFullYear()
function formatDate(value:string | null | undefined){
 const date=value?new Date(value):null;if(!date||Number.isNaN(date.getTime()))return ''
 const hour=date.getHours(),ampm=hour<6?'凌晨':hour<12?'上午':hour<18?'下午':'晚上'
 return `${date.getFullYear()}年${date.getMonth()+1}月${date.getDate()}日 ${ampm}${hour}:${date.getMinutes()}`
}
async function getComment(){
 if(props.article.hasPassword)return
 try{
  state.error='';state.ready=false
  const payload:any=await $fetch('/api/public/comments',{query:{articleId:props.article.id,pageIndex:state.pageIndex,pageSize:10}})
  const data=payload?.data??payload
  state.comments=Array.isArray(data?.rows)?data.rows:[]
  state.totalSize=Number(data?.totalSize??0);state.totalPage=Number(data?.totalPage??0);state.pageIndex=Number(data?.pageIndex??state.pageIndex);state.ready=true
 }catch(e:any){state.error=e?.data?.msg||e?.message||'评论加载失败';state.ready=true}
}
function scrollToDom(dom:Element|null,sub=150){const scroller=document.querySelector('#__nuxt');if(!scroller||!dom)return;scroller.scrollTo({top:dom.getBoundingClientRect().top+scroller.scrollTop-sub,behavior:'smooth'})}
async function getCommentAndScrollTo(){await getComment();await nextTick();scrollToDom(document.querySelector('#comments'),150)}
function imgError(e:Event){const img=e.target as HTMLImageElement;if(img.dataset.fallback)return;img.dataset.fallback='1';img.src='/avatars/mint.svg'}
function gravatar(mail:string){return `https://cravatar.cn/avatar/${md5(String(mail).trim().toLowerCase())}?d=robohash&s=500`}
function reloadCommentRules(){replyRule.content.trigger=false;replyRule.email.trigger=false;replyRule.nickName.trigger=false}
function reloadComment(){replyData.content='';replyData.email='';replyData.nickName='';replyData.url='';replyData.commentId=0;replyData.replyData={}}
async function sendComment(){
 reloadCommentRules();await nextTick()
 replyRule.content.trigger=!replyData.content.trim();replyRule.email.trigger=!replyData.email.trim();replyRule.nickName.trigger=!replyData.nickName.trim()
 if(replyRule.content.trigger||replyRule.email.trigger||replyRule.nickName.trigger){state.error='好好检查再发评论哦';state.status='';return}
 if(state.submitting)return
 state.submitting=true;state.error='';state.status=''
 const saved={nickName:replyData.nickName.trim(),email:replyData.email.trim().toLowerCase(),url:replyData.url,commentId:replyData.commentId}
 try{
  if(state.pending.email){await apiRequest('/api/reader/comments/confirm',{email:state.pending.email,token:state.code.trim()},'POST');state.pending.email=''}
  const result=await apiRequest<{pending?:boolean}>('/api/reader/comments',{...saved,articleId:props.article.id,content:replyData.content},'POST')
  state.status=result?.pending?'评论已进入审核，站长通过后会显示。':'评论成功'
  reloadComment();await getCommentAndScrollTo()
 }catch(e:any){
  if(e?.code==='EMAIL_PROOF'){
   const result=await apiRequest<any>('/api/reader/verification',{email:saved.email,articleId:props.article.id},'POST')
   state.pending.email=saved.email;state.status=result?.sent?'确认邮件已发送，请输入邮件里的确认码并再次发送评论。':'发送失败，请稍后重试'
  }else{state.error=e?.message||'评论发送失败'}
 }finally{state.submitting=false}
}
function selectReply(item:any){replyData.commentId=item.id;replyData.replyData=item;scrollToDom(document.querySelector('#comments'),150)}
function cancelReply(){replyData.commentId=0;replyData.replyData={}}
onMounted(async()=>{
 const scroller=document.querySelector('#__nuxt');if(scroller&&scroller.scrollTop>0)scroller.scrollTo({top:0,behavior:'smooth'})
 await nextTick();const el=content.value
 if(el&&!props.article.hasPassword&&!props.article.opening){
  await applyArticleSyntax(el)
  try{const {default:Viewer}=await import('viewerjs');viewer=new Viewer(el)}catch{}
 }
 await getComment()
})
onBeforeUnmount(()=>{try{viewer?.destroy?.()}catch{}})
</script>
<template>
 <div id="contentBox">
  <div class="dot"></div>
  <div id="title">{{article.title}}</div>
  <div v-if="article.opening" id="lockPanel">这篇文章需要阅读凭证。请打开文章链接中收到的邮件，从邮件里的私人阅读入口继续。</div>
  <div v-else id="content" ref="content" v-html="article.content"></div>
  <div id="links"></div>
  <div id="comments" v-if="!article.hasPassword&&state.ready">
   <div class="totals"><Comment size="18"/> 评论 <span class="num">{{state.totalSize}}</span></div>
   <div class="reply">
    <div><div :class="{error:replyRule.content.trigger}"><p><span v-if="replyData.commentId==0">内容</span><span v-else>回复 @{{replyData.replyData.nickName}}</span><span class="red"> *</span><span v-if="replyRule.content.trigger" class="red">{{replyRule.content.tip}}</span></p><textarea id="commentContent" rows="4" placeholder="吐槽一下？" maxlength="4000" v-model="replyData.content"></textarea></div></div>
    <div><div :class="{error:replyRule.nickName.trigger}"><p><span>昵称</span><span class="red"> *</span><span v-if="replyRule.nickName.trigger" class="red">{{replyRule.nickName.tip}}</span></p><input type="text" placeholder="尊姓大名？" maxlength="60" autocomplete="nickname" v-model="replyData.nickName"></div><div :class="{error:replyRule.email.trigger}"><p><span>邮箱</span><span class="red"> *</span><span v-if="replyRule.email.trigger" class="red">{{replyRule.email.tip}}</span></p><input type="text" placeholder="方便回复您的信息" maxlength="200" autocomplete="email" v-model="replyData.email"></div></div>
    <div><div><p>网站</p><input type="text" placeholder="例：https://blog.n0ts.top" maxlength="400" autocomplete="url" v-model="replyData.url"></div></div>
    <div><div class="submit" @click="sendComment"><span v-if="replyData.commentId==0">发送</span><span v-else>回复 @{{replyData.replyData.nickName}}</span></div><div class="submit closeReply" @click="cancelReply" v-if="replyData.commentId!=0">取消回复</div></div>
   </div>
   <div v-if="state.pending.email" class="email-proof"><input v-model="state.code" aria-label="六位邮箱确认码" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="邮件内的六位确认码"><small>确认后会提交同一条评论，站长审核后展示。</small></div>
   <p v-if="state.error||state.status" role="status" :class="['comment-feedback',{red:state.error}]">{{state.error||state.status}}</p>
   <div class="list">
    <div v-for="(item,index) in state.comments" :key="item.id??index">
     <div>
      <div class="avatar"><img :src="item.headImage?item.headImage:gravatar(item.email)" :alt="item.nickName" @error="imgError"></div>
      <div class="info"><div><span class="nickname">{{item.nickName}}</span><span class="time">{{formatDate(item.createTime)}}</span></div><div class="content">{{item.content}} <div class="replyBtn" @click="selectReply(item)">{{ ' ' }}回复 <p>@{{item.nickName}}</p></div></div></div>
     </div>
     <div class="children" v-for="(item2,index2) in item.children" :key="item2.id??index2">
      <div class="avatar"><img :src="item2.headImage?item2.headImage:gravatar(item2.email)" :alt="item2.nickName" @error="imgError"></div>
      <div class="info"><div><span class="nickname">{{item2.nickName}}</span><span class="time">{{formatDate(item2.createTime)}}</span></div><div class="content"><span class="parent" v-if="item2.parentName!=item2.nickName"><span>@{{item2.parentName}}</span>：</span>{{item2.content}} <div class="replyBtn" @click="selectReply(item2)">{{ ' ' }}回复 <p>@{{item2.nickName}}</p></div></div></div>
     </div>
    </div>
   </div>
   <el-pagination v-if="state.totalPage>0" background layout="prev, pager, next, total" :page-count="Math.max(1,state.totalPage)" :total="state.totalSize" :current-page="state.pageIndex" size="small" @current-change="(n:number)=>{state.pageIndex=n;getCommentAndScrollTo()}"/>
  </div>
 </div>
</template>
