<script setup lang="ts">
import type { LocationQueryValue } from 'vue-router'
const route = useRoute()
const articleId = String(route.params.id)
const isNew = articleId === 'new'
import workbenchAuth from '~/middleware/workbench-auth'
definePageMeta({layout:'workbench',middleware:workbenchAuth})
const { data:assets } = await useAsyncData('editor-assets',()=>apiRequest<any>('/api/manage/editor-assets',undefined,'GET'))
interface Draft {
  id:number; title:string; content:string; introduction:string; cover:string; coverAlt:string
  pageName:string; classifyId:number; tagIds:number[]; isDraft:boolean; publishedAt:string
  password:string; clearPassword:boolean; seoTitle:string; seoDescription:string
}
const state = reactive<Draft>({
  id:0, title:'', content:'', introduction:'', cover:'', coverAlt:'', pageName:'',
  classifyId:assets.value?.categories?.[0]?.id??1, tagIds:[], isDraft:true, publishedAt:'',
  password:'', clearPassword:false, seoTitle:'', seoDescription:'',
})
const errors = reactive<Record<string,string>>({})
const status = ref('')
const busy = ref(false)
const mode = ref<'write'|'preview'|'history'>('write')
const history = ref<any[]>([])
const savedAt = ref('')
const dirty = ref(false)
const pristine = ref('')
watch(state,()=>{
 if(!pristine.value)return
 if(JSON.stringify(state)!==pristine.value){dirty.value=true;status.value='有尚未保存的修改';errors.title=''}
},{deep:true})
if(!isNew){
 if(!/^\d+$/.test(articleId))throw createError({statusCode:404,statusMessage:'文章编号无效'})
 const original=await apiRequest<any>('/api/manage/articles/'+articleId).catch(()=>null)
 if(!original)throw createError({statusCode:404,statusMessage:'文章不存在',fatal:true})
 applyArticle(original)
}
function applyArticle(article:any){
 const images=Array.isArray(article.images)?article.images:[]
 const cover=images.find((image:string)=>!String(article.content??'').includes(image))??''
 Object.assign(state,{
  ...article,images,cover,password:'',clearPassword:false,tagIds:(article.articleTags??[]).map((t:any)=>t.id),articleTags:article.articleTags??[],
  publishedAt:article.publishedAt?String(dateInput(article.publishedAt)):'',isDraft:Boolean(article.isDraft),pageName:article.pageName??'',
 })
}
const covers = [['','不使用封面'],['/covers/notes.svg','闲笔 · 纸上灵感'],['/covers/code.svg','工程 · 代码的节奏'],['/covers/reading.svg','手记 · 阅读时光'],['/covers/night.svg','灵感 · 夜色与星光']]
onMounted(()=>{
 pristine.value=JSON.stringify(state)
 if(isNew){
  const saved=sessionStorage.getItem('n0ts-draft:new')
  if(saved&&window.confirm('发现上次未保存的编辑内容，要恢复吗？'))Object.assign(state,JSON.parse(saved))
  pristine.value=JSON.stringify(state)
 }
})
onBeforeRouteLeave(()=>!dirty.value||window.confirm('当前文章有未保存的修改，确定离开吗？'))
watch(state,()=>{if(dirty.value&&isNew)sessionStorage.setItem('n0ts-draft:new',JSON.stringify(state))},{deep:true})
async function save(publish=false){
 if(busy.value)return
 busy.value=true;status.value='';Object.keys(errors).forEach(key=>delete errors[key])
 try{
  if(publish&&!window.confirm('确定发布这篇文章吗？发布后将出现在博客和列表中。'))return
  // Saving edits to an already public post keeps it public; only an explicit
  // publish turns an existing draft into a public article.
  const data=await apiRequest<{id:number}>('/api/manage/articles'+(isNew?'':'/'+state.id),{
   ...state,publish:publish||!state.isDraft,isDraft:publish?false:state.isDraft,password:state.password||undefined,
  },isNew?'POST':'PUT')
  dirty.value=false;sessionStorage.removeItem('n0ts-draft:'+articleId);savedAt.value=new Date().toLocaleTimeString('zh-CN')
  if(isNew)return navigateTo({path:'/manage/articles/'+data.id,replace:true})
  const updated=await apiRequest<any>('/api/manage/articles/'+data.id)
  applyArticle(updated)
  dirty.value=false;pristine.value=JSON.stringify(state);status.value=publish?'已发布，访客现在可以查看。':state.isDraft?'草稿已保存。':'已保存更新，访客现在可以查看。'
 }catch(e:any){Object.assign(errors,e.fields??{});status.value=e.message}finally{busy.value=false}
}
async function insert(text:string){
 const textarea=document.getElementById('article-source') as HTMLTextAreaElement|null
 const at=textarea?.selectionStart??state.content.length
 state.content=state.content.slice(0,at)+text+state.content.slice(at)
 await nextTick()
 if(textarea){textarea.focus();textarea.setSelectionRange(at+text.length,at+text.length)}
}
async function upload(event:Event){
 const file=(event.target as HTMLInputElement).files?.[0];if(!file)return
 if(file.size>500*1024){status.value='较大的图片请先压缩到 500 KB 以内，再点击插入。';return}
 const url=await new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=()=>reject(new Error('图片读取失败'));r.readAsDataURL(file)})
 await insert('<figure><img src="'+url+'" alt="'+file.name.replace(/[<>"/]/g,'').slice(0,100)+'"></figure>')
 status.value='图片已插入正文，本地正文不会自动上传到图床。';mode.value='write'
}
async function openHistory(){
 try{history.value=await apiRequest<any[]>('/api/manage/articles/'+state.id+'/revisions',undefined,'GET');mode.value='history'}catch(e:any){status.value=e.message}
}
async function restore(rev:any){
 if(!window.confirm(`恢复「${localeTime(rev.createdTime,true)}」的版本？当前正文会先保存为新的历史版本。`))return
 try{
  const updated=await apiRequest<any>('/api/manage/articles/'+state.id+'/revisions',{revisionId:rev.id},'POST')
  applyArticle(updated);dirty.value=false;pristine.value=JSON.stringify(state)
  history.value=await apiRequest<any[]>('/api/manage/articles/'+state.id+'/revisions',undefined,'GET')
  status.value=updated.isDraft?'草稿已恢复。':'已恢复此版本，访客现在可以查看。'
 }catch(e:any){status.value=e.message}
}
function insertHeading(){return insert('<h2>小节标题</h2>\n')}
function insertLink(){return insert('<p><a href="https://example.com">链接文字</a></p>')}
function insertStrong(){return insert('<strong>重点文字</strong>')}
function insertSample(){return insert('<figure><img src="/covers/notes.svg" alt="图片说明"></figure>')}
function insertCode(){return insert('<pre><code>const example = 1;</code></pre>\n')}
const fromQuery=(value:LocationQueryValue|LocationQueryValue[]|undefined)=>Array.isArray(value)?String(value[0]??''):String(value??'')
</script>
<template>
 <div class="pagehead">
  <div><NuxtLink to="/manage/articles" class="breadcrumbline">← 返回文章管理</NuxtLink><h1>{{isNew?'写一篇新文章':state.title||'编辑文章'}}</h1><p>正文支持 HTML，可以插入标题、引用、表格、图片和代码块。</p></div>
  <div class="gap">
   <NuxtLink v-if="state.id" class="btn" :to="`/${state.id}.html?preview=1`" target="_blank" rel="noopener" @click="dirty=false"><UiIcon name="eye"/>预览文章</NuxtLink>
   <button class="btn" :disabled="busy" @click="save(false)"><UiIcon name="doc"/>保存草稿</button>
   <button class="btn primary" :disabled="busy" @click="save(true)"><UiIcon name="spark"/>发布文章</button>
  </div>
 </div>
 <div v-if="status" role="status" class="notice" :class="{error:Object.keys(errors).length>0,neutral:dirty&&!Object.keys(errors).length}">{{status}}</div>
 <div class="editor">
  <div>
   <div class="panel">
    <div class="editor-toolbar">
     <button class="btn small" :class="{primary:mode==='write'}" @click="mode='write'"><UiIcon name="edit"/>编辑</button>
     <button class="btn small" :class="{primary:mode==='preview'}" @click="mode='preview'"><UiIcon name="eye"/>预览正文</button>
     <button v-if="state.id" class="btn small" :class="{primary:mode==='history'}" @click="openHistory"><UiIcon name="history"/>历史版本</button>
     <span v-if="savedAt&&!dirty">已保存于 {{savedAt}}</span>
    </div>
    <label class="field" style="padding:17px 20px 0;margin-top:0" :class="{invalid:!!errors.title}"><span>文章标题 <small>{{state.title.length}} / 180</small></span><UiInput name="title" autocomplete="off" v-model="state.title" maxlength="180" placeholder="写下清晰的标题…" /><i v-if="errors.title">{{errors.title}}</i></label>
    <div v-if="mode==='write'">
     <div class="editor-toolbar" aria-label="正文格式工具">
      <button class="btn small" @click="insertHeading">H2</button>
      <button class="btn small" @click="insert('<p>这里写下正文。</p>\n')">段落</button>
      <button class="btn small" @click="insert('<blockquote>一句值得记住的话。</blockquote>\n')">引用</button>
      <button class="btn small" @click="insert('<ul><li>第一项</li><li>第二项</li></ul>\n')">列表</button>
      <button class="btn small" @click="insertCode">代码</button>
      <button class="btn small" @click="insertLink">链接</button>
      <label class="btn small"><UiIcon name="image"/> 插入图片<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" style="display:none" @change="upload"></label>
      <button class="btn small" @click="insertStrong">加粗</button>
      <button class="btn small" @click="insertSample">示例封面</button>
      <span>源码编辑 · {{state.content.length.toLocaleString()}} 字符</span>
     </div>
     <UiTextarea id="article-source" v-model="state.content" class="editor-html" :rows="18" spellcheck="false" aria-label="文章 HTML 正文" placeholder="从这里开始写……支持 HTML 内容。" />
    </div>
    <div v-else-if="mode==='preview'" class="previewhtml" style="padding-top:0">
     <div class="editor-toolbar" style="margin:0 -25px 20px"><button class="btn small" @click="mode='write'"><UiIcon name="back"/>返回编写</button></div>
     <h1>{{state.title||'尚未填写标题'}}</h1><div v-if="!state.content" class="muted">还没有可预览的正文。</div><div v-html="state.content"/>
    </div>
    <div v-else>
     <div class="panel-head" style="border-top:1px solid var(--line)"><h2>历史版本</h2><button class="btn small" @click="mode='write'">返回正文</button></div>
     <div v-if="!history.length" class="empty">保存对文字的修改后，这里会出现历史版本。</div>
     <div v-for="version in history" :key="version.id" class="pad" style="display:flex;align-items:center;justify-content:space-between;border-top:1px solid var(--line);padding-top:15px">
      <div><strong style="font-size:13px">{{version.title}}</strong><p class="muted" style="margin:3px 0">{{localeTime(version.createdTime,true)}}</p></div><button class="btn small" @click="restore(version)">恢复此版本</button>
     </div>
    </div>
   </div>
  </div>
  <div class="aside">
   <section class="panel">
    <div class="panel-head"><h2>发布设置</h2></div>
    <div class="pad">
     <label class="field"><span>分类</span><UiSelect v-model="state.classifyId" :options="(assets?.categories??[]).map((category:any)=>({value:category.id,label:category.name}))" /><NuxtLink to="/manage/categories" style="font-weight:400;font-size:11px">管理分类与标签</NuxtLink></label>
     <div class="field"><span>标签 <small>可多选</small></span><UiCheckGroup v-model="state.tagIds" :options="(assets?.tags??[]).map((tag:any)=>({value:tag.id,label:tag.name}))"><span v-if="!assets?.tags?.length" class="muted">还没有标签，<NuxtLink to="/manage/categories">创建</NuxtLink></span></UiCheckGroup></div>
     <label class="field"><span>地址别名 <small>可选，保存后用于 /别名</small></span><UiInput v-model="state.pageName" maxlength="100" placeholder="用英文字母和连字符" :invalid="!!errors.pageName" /><i v-if="errors.pageName">{{errors.pageName}}</i><small class="muted">不填写则使用 {{state.id||'编号'}}.html，修改只影响新链接。</small></label>
     <div class="field"><span>文章访问密码 <small>可选</small></span><UiInput type="password" autocomplete="new-password" v-model="state.password" maxlength="100" placeholder="留空将保留原密码" :invalid="!!errors.password" /><i v-if="errors.password">{{errors.password}}</i><UiCheckbox v-if="state.id" v-model="state.clearPassword" label="清除已有密码，改为公开阅读" /></div>
     <div v-if="state.id" class="field"><span>发布时间 <small>用于归档及新发布</small></span><UiInput type="datetime-local" :model-value="state.publishedAt" disabled aria-label="发布时间" /></div>
    </div>
   </section>
   <section class="panel">
    <div class="panel-head"><h2>封面与摘要</h2></div>
    <div class="pad">
     <label class="field"><span>封面插画</span><UiSelect v-model="state.cover" :options="covers.map((cover:any)=>({value:cover[0],label:cover[1]}))" /></label>
     <img v-if="state.cover" :src="state.cover" :alt="state.coverAlt||'封面预览'" width="640" height="320" style="width:100%;height:114px;object-fit:cover;border-radius:7px;margin-bottom:9px">
     <label class="field"><span>图片替代说明</span><UiInput v-model="state.coverAlt" maxlength="180" placeholder="描述图片内容，方便读屏与搜索" /></label>
     <label class="field"><span>文章摘要 <small>留空将自动生成</small></span><UiTextarea v-model="state.introduction" maxlength="1200" placeholder="用一两句话告诉读者这篇文章的价值" :rows="4" /></label>
    </div>
   </section>
   <section class="panel">
    <div class="panel-head"><h2>搜索引擎信息 <small>可选</small></h2></div>
    <div class="pad">
     <label class="field"><span>SEO 标题</span><UiInput v-model="state.seoTitle" maxlength="120" placeholder="不填写则使用文章标题" :invalid="!!errors.seoTitle" /><i v-if="errors.seoTitle">{{errors.seoTitle}}</i></label>
     <label class="field"><span>搜索结果描述</span><UiTextarea v-model="state.seoDescription" :rows="3" maxlength="700" placeholder="不填写则使用文章摘要" /></label>
    </div>
   </section>
  </div>
 </div>
</template>
