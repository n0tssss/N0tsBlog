<script setup lang="ts">
import workbenchAuth from '~/middleware/workbench-auth'
definePageMeta({layout:'workbench',middleware:workbenchAuth})
const {data:profile,refresh}=await useAsyncData('profile-settings',()=>apiRequest<any>('/api/manage/overview',undefined,'GET'),{transform:x=>x.profile})
const nickName=ref(profile.value?.nickName??''),current=ref(''),password=ref(''),confirmPassword=ref('');const message=ref(''),error=ref(''),busy=ref(false),uploading=ref(false);const p=computed(()=>profile.value)
async function saveProfile(){error.value='';message.value='';try{await apiRequest('/api/profile',{nickName:nickName.value},'PUT');await refresh();const auth=useState<SessionInfo|null>('blog-session',()=>null);if(auth.value?.user)auth.value.user.nickName=nickName.value;message.value='昵称已更新。'}catch(e:any){error.value=e.message}}
async function changePassword(){if(password.value!==confirmPassword.value){error.value='两次输入的新密码不一致';return}error.value='';message.value='';busy.value=true;try{const d=await apiRequest<{csrf:string}>('/api/auth/password',{current:current.value,password:password.value,confirmPassword:confirmPassword.value});const auth=await useAuth();if(auth)auth.csrf=d.csrf;current.value='';password.value='';confirmPassword.value='';message.value='密码已更新，其他会话已失效。'}catch(e:any){error.value=e.message}finally{busy.value=false}}
async function restoreBackup(event:Event){
 const file=(event.target as HTMLInputElement).files?.[0];if(!file)return;error.value=''
 if(!window.confirm('上传验证过程的快照不会自动覆盖数据。确认只导入你的 N0ts 备份？'))return
 uploading.value=true;try{const buf=await file.arrayBuffer();if(buf.byteLength>64*1024*1024)throw new Error('文件超过 64 MB 上限');const r=await apiRequest('/api/manage/backup-verify',{data:Array.from(new Uint8Array(buf))},'POST');message.value=r.message}catch(e:any){error.value=e.message}finally{uploading.value=false;if(event.target) (event.target as HTMLInputElement).value=''}
}
async function logout(){try{const auth=await useAuth();await apiRequest('/api/auth/logout',{},'POST');const session=useState<any>('blog-session');session.value=null;await navigateTo('/auth/verify')}catch(e:any){error.value=e.message}}
async function backup(){
 if(busy.value)return;busy.value=true;error.value='';message.value=''
 try{
  const auth=await useAuth();const response=await fetch('/api/manage/backup',{credentials:'same-origin',headers:auth?.csrf?{'x-blog-csrf':auth.csrf}:{}})
  if(!response.ok){const body=await response.json().catch(()=>null);throw new Error(body?.msg||'未能下载数据库备份')}
  const encrypted=await response.blob();if(encrypted.size>65*1024*1024)throw new Error('备份超过下载上限')
  const url=URL.createObjectURL(encrypted),anchor=document.createElement('a');anchor.href=url;anchor.download=`n0ts-${new Date().toISOString().slice(0,10)}.blogbackup`;document.body.appendChild(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)
  message.value='已生成加密备份。请保存一份安全的离线副本，并记住密钥同样需要保密。'
 }catch(e:any){error.value=e.message}finally{busy.value=false}
}

useHead({title:'账号与安全 · 写作台'})
</script><template><div class="pagehead"><div><div class="eyebrow">ACCOUNT / 你的账号</div><h1>账号与安全</h1><p>管理个人资料、登录密码和站长的备份。此界面不允许创建新的管理员或修改账号角色。</p></div><button class="btn" @click="logout"><UiIcon name="logout"/>退出登录</button></div><div v-if="error||message" class="notice" :class="{error:!!error}" role="status">{{error||message}}</div><div class="login-grid"><section class="panel"><div class="panel-head"><h2>个人资料</h2><span class="statusbadge">{{roleLabel(p?.role??3)}}</span></div><div class="pad"><label class="field">账号<UiInput :model-value="p?.account ?? ''" disabled /></label><label class="field">邮箱<UiInput :model-value="p?.email ?? ''" disabled /></label><label class="field">展示昵称<UiInput v-model="nickName" maxlength="60" required /></label><button class="btn primary" @click="saveProfile">保存昵称</button></div></section><section class="panel"><div class="panel-head"><h2>修改登录密码</h2></div><form class="pad" @submit.prevent="changePassword"><label class="field">当前密码<UiInput type="password" v-model="current" required autocomplete="current-password" placeholder="输入正在使用的登录密码" /></label><label class="field">新密码<UiInput type="password" v-model="password" required autocomplete="new-password" minlength="12" maxlength="128" placeholder="至少 12 位，建议包含独立密码管理器随机串" /></label><label class="field">确认新密码<UiInput type="password" v-model="confirmPassword" required autocomplete="new-password" minlength="12" maxlength="128" /></label><button class="btn primary" :disabled="busy">{{busy?'正在更新…':'更新密码并保留当前登录'}}</button></form></section></div>
<section v-if="p?.role===1" class="panel"><div class="panel-head"><div><h2>备份与恢复</h2><small>个人站点只需要一份可验证的数据库快照</small></div><button class="btn" @click="backup"><span>{{busy?'正在生成…':'下载数据库快照'}}</span></button></div><div class="docs"><p>下载包含全部文章与设置的加密完整快照（包含登录、媒体数据及访问凭据）。不要把备份上传到公开网盘。回复时先停服务，保留当前数据，只还原数据库后再启动并验证。</p><p>可上传小于 64 MB 的文件进行解密、全库完整性与管理员校验。在线界面不会覆盖正在写入的数据库；停服后使用 <code>scripts/restore.mjs</code> 完成恢复。</p><label class="btn small">校验备份文件<input type="file" accept=".blogbackup,application/octet-stream" aria-label="选择完整备份" :disabled="uploading" @change="restoreBackup" style="display:none"></label><small>直接复制 <code>.data</code> 整个目录并保持文件私有也是可行的冷备份方式。不要遗漏 WAL 或密钥。</small></div></section>
<section v-else class="panel"><div class="panel-head"><h2>账号说明</h2></div><div class="docs">你当前是作者账号，可以写文章与回复自己的文章评论。站点设置、链接与备份属于管理员。若需新增共用账号，请站长按文档管理账号，不要与别人共享登录凭据。</div></section>

</template>
