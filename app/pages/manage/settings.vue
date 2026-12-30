<script setup lang="ts">
import workbenchAuth from '~/middleware/workbench-auth'
import { normalizeThemeColor, themeColorVars } from '~/utils/theme-color'
definePageMeta({layout:'workbench',middleware:workbenchAuth})
const {data:mails,refresh:refreshMails}=await useAsyncData('mail-settings',()=>apiRequest<any>('/api/auth/mail-status',undefined,'GET'))
const {data:conf,refresh:refreshConf}=await useAsyncData<any[], any[]>('site-settings',()=>apiRequest<any[]>('/api/manage/settings',undefined,'GET'),{default:()=>[]})
const confEditor=ref<any[]>([])
const {data:featured,refresh:refreshFeatured}=await useAsyncData('feature-settings',()=>apiRequest<any>('/api/manage/featured',undefined,'GET'),{default:()=>({slots:[],articles:[]})})
const smtp=reactive({host:mails.value?.host??'',port:mails.value?.port||465,secure:mails.value?.port!==587,user:'',password:'',from:mails.value?.from??''})
const logPage=ref(1);const logEntries=ref<any[]>([]);const logMeta=ref({totalPage:1,totalSize:0});const testing=ref(false);const notice=ref('');const err=ref('');const tab=ref('general');const rendered=ref(false)
const themePresets=['#5fb4f1','#38bdf8','#0ea5e9','#6366f1','#8b5cf6','#ec4899','#f97316','#10b981']
const themeColor=ref('#5fb4f1')
const themePreviewStyle=computed(()=>themeColorVars(normalizeThemeColor(themeColor.value)))
watch(featured,f=>{
  if(!f)return
  if(!Array.isArray(f.slots))f.slots=[]
  for(const slot of ['top','bottom']){
    if(!f.slots.some((x:any)=>x.slot===slot))f.slots.push({slot,articleId:f.articles?.[0]?.id??0,shortHeading:'',badge:'',asset:'/covers/notes.svg',enabled:true})
  }
},{immediate:true})
watch(mails,(m)=>{if(m&&!smtp.host){Object.assign(smtp,{host:m.host,port:m.port||465,secure:m.port!==587,user:m.user??'',from:m.from??''})}},{immediate:true})
async function loadLogs(){const r=await apiRequest<any>('/api/manage/logs',{pageIndex:logPage.value,pageSize:16},'GET');logEntries.value=r.rows;logMeta.value={totalPage:r.totalPage,totalSize:r.totalSize}}
watch(tab,v=>{if(v==='logs')void loadLogs()})
function fillEditor(settings:any[]){
  confEditor.value=settings.map(x=>({...x}))
  const fields={'blogTitle':'站点名称','blogSubTitle':'站点副标题','description':'搜索引擎描述','keywords':'关键词','favicon':'站点图标 URL','adminName':'博主昵称','adminMail':'博主的邮箱','adminHead':'头像 URL','adminDescription':'站点简介','createTime':'建站起始日','beian':'备案信息','beianLink':'备案链接','articleIntroductionNum':'文章列表摘要最多保留字数','themeColor':'主题色'}
  for(const [id,introduce] of Object.entries(fields)){if(!confEditor.value.some((x:any)=>x.name===id))confEditor.value.push({name:id,introduce,value:id==='themeColor'?'#5fb4f1':'',isPublic:true})}
  const theme=confEditor.value.find((x:any)=>x.name==='themeColor')
  if(theme) themeColor.value=normalizeThemeColor(theme.value)
}
watch(conf,settings=>{
  if(!settings?.length)return
  const theme=settings.find((x:any)=>x.name==='themeColor')
  if(theme) themeColor.value=normalizeThemeColor(theme.value)
  if(!rendered.value){rendered.value=true;fillEditor(settings)}
},{immediate:true})
onMounted(()=>{if(conf.value?.length&&!rendered.value){rendered.value=true;fillEditor(conf.value)}})
function setEditorValue(name:string,value:string){const field=confEditor.value.find((x:any)=>x.name===name);if(field)field.value=value}
function editorValue(name:string){return confEditor.value.find((x:any)=>x.name===name)?.value??''}
const groups:any[]=[
  {title:'站点身份',caption:'这些信息会用于首页、页脚与分享预览',fields:[['blogTitle','站点名称'],['blogSubTitle','站点副标题'],['description','站点描述'],['keywords','关键词']]},
  {title:'博主资料',caption:'介绍这个空间的主人',fields:[['adminName','博主昵称'],['adminHead','头像地址'],['adminDescription','简介'],['adminMail','邮箱（仅管理员可见）']]},
  {title:'展示与备案',caption:'日期用于页脚，自定义页脚代码在独立沙箱页面显示',fields:[['favicon','图标地址'],['createTime','建站起始日'],['beian','备案信息'],['beianLink','备案链接'],['footerCode','页脚代码'],['articleIntroductionNum','摘要保留字数']]},
]
async function saveConfig(name:string,patch:any){err.value='';notice.value='';try{await apiRequest('/api/manage/settings/'+name,patch,'PUT');notice.value='设置已保存。';await refreshConf()}catch(e:any){err.value=e.message}}
async function saveDescriptionGroup(fields:(string | undefined)[][]) { err.value='';notice.value='';try{for(const [name] of fields){if(name)await apiRequest('/api/manage/settings/'+name,{value:confEditor.value.find((x:any)=>x.name===name)?.value??'',isPublic:true},'PUT')}notice.value='站点资料已保存。';await refreshConf()}catch(e:any){err.value=e.message||'设置有部分未保存，请重新检查'} }
async function saveThemeColor(){
  err.value='';notice.value=''
  const raw=String(themeColor.value??'').trim()
  if(!/^#[0-9a-fA-F]{6}$/.test(raw)){err.value='请输入 #RRGGBB 格式的主题色，例如 #5fb4f1';return}
  const value=normalizeThemeColor(raw)
  try{
    await apiRequest('/api/manage/settings/themeColor',{value,isPublic:true},'PUT')
    themeColor.value=value
    const field=confEditor.value.find((x:any)=>x.name==='themeColor');if(field)field.value=value
    if(import.meta.client){for(const [key,val] of Object.entries(themeColorVars(value)))document.documentElement.style.setProperty(key,val)}
    await refreshNuxtData('site-chrome:p3')
    await refreshConf()
    notice.value='主题色已保存，博客前台与写作台已同步更新。'
  }catch(e:any){err.value=e.message}
}
async function saveMail(){err.value='';notice.value='';testing.value=true;try{const result=await apiRequest('/api/auth/mail-config',{...smtp,verify:true},'PUT');if(mails.value)Object.assign(mails.value,result);smtp.password='';notice.value='SMTP 连接与测试投递成功，发信配置已保存。'}catch(e:any){err.value=e.message}finally{testing.value=false}}
async function saveFeatured(slot:string,item:any){try{await apiRequest('/api/manage/featured',{slot,articleId:item.articleId||Number(featured.value.articles[0]?.id||1),shortHeading:item.shortHeading,badge:item.badge,asset:item.asset||'/covers/notes.svg',enabled:item.enabled!==false},'PUT');notice.value='首页推荐已保存。';await refreshFeatured()}catch(e:any){err.value=e.message}}
useHead({title:'站点设置 · 写作台'})
</script>
<template>
  <div class="pagehead">
    <div><div class="eyebrow">SETTINGS / 个性化你的空间</div><h1>站点设置</h1><p>从名字、外观到发信配置，用熟悉的设置管理博客。公开字段会立即刷新。</p></div>
  </div>
  <div class="panel"><div class="panel-head"><div class="tabs"><button @click="tab='general'" :class="{active:tab==='general'}">站点资料</button><button @click="tab='mail'" :class="{active:tab==='mail'}">发信配置</button><button @click="tab='featured'" :class="{active:tab==='featured'}">首页推荐</button><button @click="tab='logs'" :class="{active:tab==='logs'}">操作日志</button></div></div></div>
  <div v-if="notice||err" class="notice" :class="{error:!!err}" role="alert">{{err||notice}}</div>

  <template v-if="tab==='general'">
    <section v-for="group in groups" :key="group.title" class="panel">
      <div class="panel-head"><div><h2>{{group.title}}</h2><small>{{group.caption}}</small></div></div>
      <div class="pad">
        <div class="fields">
          <label v-for="[name,label] in group.fields" :key="name" class="field" v-show="!!name">
            <span>{{label}}</span>
            <UiTextarea v-if="name==='description'||name==='footerCode'||name==='adminDescription'" :rows="3" :model-value="editorValue(name!)" @update:model-value="setEditorValue(name!, $event)" :placeholder="`填写${label}`" />
            <UiInput v-else :model-value="editorValue(name!)" @update:model-value="setEditorValue(name!, $event)" :placeholder="`填写${label}`" />
          </label>
        </div>
        <div class="gap"><button class="btn primary" @click="saveDescriptionGroup(group.fields)">保存{{group.title}}</button><small class="muted">变更后访客刷新生效，无需重新构建。</small></div>
      </div>
    </section>

    <section class="panel theme-panel">
      <div class="panel-head"><div><h2>主题外观</h2><small>主题色会同步应用到博客前台与写作台，默认使用当前浅蓝色</small></div></div>
      <div class="pad">
        <div class="theme-editor">
          <div class="theme-preview" :style="themePreviewStyle">
            <div class="theme-preview-card">
              <div class="theme-preview-badge">主题预览</div>
              <h3>浅蓝与白，清爽而专注</h3>
              <p>按钮、标签、链接与后台导航会跟随主题色变化。保存后立即生效，无需重新构建。</p>
              <div class="theme-preview-actions">
                <span class="theme-preview-btn">主要按钮</span>
                <span class="theme-preview-btn ghost">次要按钮</span>
                <span class="theme-preview-link">文字链接</span>
              </div>
            </div>
          </div>
          <div class="theme-controls">
            <label class="field"><span>主题色</span><UiColorPicker v-model="themeColor" :presets="themePresets" /></label>
            <p class="muted">当前主题色：<code>{{ themeColor }}</code>。默认使用博客当前的浅蓝色 <code>#5fb4f1</code>。</p>
            <div class="gap"><button class="btn primary" @click="saveThemeColor">保存主题色</button><button class="btn" @click="themeColor='#5fb4f1'">恢复默认浅蓝</button></div>
          </div>
        </div>
      </div>
    </section>
  </template>

  <section v-else-if="tab==='mail'" class="panel">
    <div class="panel-head"><div><h2>SMTP 发信</h2><small>用于邮箱登录、文章验证、评论与重置密码</small></div><span class="statusbadge" :class="mails?.enabled?'green':'orange'">{{mails?.enabled?'已连接配置':'尚未配置'}}</span></div>
    <div class="pad">
      <p v-if="mails?.envOverride" class="notice neutral">当前发信由部署环境变量托管，请更新环境变量。</p>
      <div class="fields">
        <label class="field">SMTP 主机<UiInput v-model="smtp.host" placeholder="smtp.example.com" :disabled="mails?.envOverride" autocomplete="off" /></label>
        <label class="field">端口<UiInput type="number" v-model.number="smtp.port" min="1" max="65535" :disabled="mails?.envOverride" /></label>
        <label class="field">SMTP 账号<UiInput v-model="smtp.user" :placeholder="mails?.host||'无需认证可留空'" autocomplete="off" :disabled="mails?.envOverride" /></label>
        <label class="field">授权码 / 密码<UiInput v-model="smtp.password" type="password" autocomplete="new-password" placeholder="不显示已保存的密码，留空保留" :disabled="mails?.envOverride" /></label>
      </div>
      <label class="field">发件人<UiInput v-model="smtp.from" placeholder="N0ts Blog &lt;blog@example.com&gt;" :disabled="mails?.envOverride" /></label>
      <div class="gap"><UiCheckbox v-model="smtp.secure" label="启用 TLS 直连（常见端口 465）" /><button class="btn primary" :disabled="testing||mails?.envOverride" @click="saveMail">{{testing?'正在连接与测试投递…':'验证连接并保存'}}</button></div>
      <p class="muted">测试邮件发往个人资料或环境变量中的管理员邮箱。授权码不进入浏览器缓存、日志，也不会从设置接口回显。推荐在首次登录前用环境变量初始化；站点未配置发信时，访客评论暂不可提交。</p>
    </div>
  </section>

  <section v-else-if="tab==='featured'" class="panel">
    <div class="panel-head"><h2>首页推荐位</h2><small>绑定真实文章，仍受文章草稿/发布时间保护</small></div>
    <div v-for="slot in ['top','bottom']" :key="slot" class="pad" style="border-top:1px solid var(--line)">
      <h3>{{slot==='top'?'上方主题推荐':'下方灵感卡片'}}</h3>
      <div class="fields">
        <label class="field">关联文章<UiSelect v-model="featured.slots.find((x:any)=>x.slot===slot)!.articleId" :options="featured.articles.map((a:any)=>({value:a.id,label:`${a.title}${a.isDraft?'（草稿）':''}`}))" /></label>
        <label class="field">徽标<UiInput v-model="featured.slots.find((x:any)=>x.slot===slot)!.badge" maxlength="20" /></label>
        <label class="field">文章名<small>留空使用文章原标题</small><UiInput v-model="featured.slots.find((x:any)=>x.slot===slot)!.shortHeading" maxlength="120" /></label>
        <label class="field">封面<UiSelect v-model="featured.slots.find((x:any)=>x.slot===slot)!.asset" :options="[{value:'/covers/notes.svg',label:'纸上灵感'},{value:'/covers/code.svg',label:'代码的节奏'},{value:'/covers/reading.svg',label:'阅读时光'},{value:'/covers/night.svg',label:'夜色灵感'}]" /></label>
      </div>
      <button class="btn primary" @click="saveFeatured(slot,featured.slots.find((x:any)=>x.slot===slot))">保存此推荐位</button>
    </div>
  </section>

  <section v-else class="panel">
    <div class="panel-head"><h2>操作日志</h2><small>只保存必要的管理元数据，自动保留最近 9000 条</small></div>
    <div class="tablewrap"><table><thead><tr><th>操作</th><th>时间</th><th>资源</th></tr></thead><tbody><tr v-for="entry in logEntries??[]" :key="entry.id"><td>{{entry.fucntionName}}</td><td style="white-space:nowrap">{{localeTime(entry.createdTime,true)}}</td><td>{{entry.uri}}</td></tr></tbody></table></div>
    <p v-if="!logEntries?.length" class="empty">还没有后台操作记录。</p>
    <div v-if="logMeta.totalPage>1" class="paging"><span>共 {{logMeta.totalSize}} 条</span><div><button class="btn small" :disabled="logPage<=1" @click="logPage--;loadLogs()">上一页</button><span>{{logPage}} / {{logMeta.totalPage}}</span><button class="btn small" :disabled="logPage>=logMeta.totalPage" @click="logPage++;loadLogs()">下一页</button></div></div>
  </section>
</template>
