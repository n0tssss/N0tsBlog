// End-to-end HTTP acceptance for management CRUD, permissions and account security.
// Runs only against a disposable SQLite fixture built with NITRO_PRESET=preview-fixture.
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { once } from 'node:events'
import { mkdtempSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const scratch=mkdtempSync(join(tmpdir(),'n0ts-management-'))
const port=await new Promise(ok=>{const s=createServer();s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>ok(p))})})
const base=`http://127.0.0.1:${port}`
const server=spawn(process.execPath,[join(root,'.output/server/index.mjs')],{cwd:root,env:{...process.env,PORT:String(port),HOST:'127.0.0.1',NODE_ENV:'production',NITRO_PRESET:'preview-fixture',NUXT_DATABASE_PATH:join(scratch,'management.sqlite'),NUXT_SITE_URL:base,NUXT_BACKUP_SECRET:'test-only-management-backup-secret-32-characters',NODE_NO_WARNINGS:'1'},stdio:['ignore','ignore','pipe']})
let log='';server.stderr.on('data',d=>log+=d.toString())
let passed=0
const check=async(name,fn)=>{await fn();passed++;console.log('PASS',name)}
async function request(path,{method='GET',body,cookie,csrf,headers={}}={}){
 const h={origin:base,...headers}
 if(body!==undefined)h['content-type']='application/json'
 if(cookie)h.cookie=cookie
 if(csrf)h['x-blog-csrf']=csrf
 return fetch(base+path,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body),redirect:'manual'})
}
async function json(path,options){const r=await request(path,options);const text=await r.text();let payload;try{payload=JSON.parse(text)}catch{payload=text}return{status:r.status,payload,headers:r.headers}}
try{
 for(let i=0;;i++){try{if((await fetch(base+'/api/public/config')).ok)break}catch{}if(i>140||server.exitCode!==null)throw Error('Preview server did not start: '+log.slice(-1800));await new Promise(r=>setTimeout(r,100))}
 const login=async(account,password)=>{const r=await request('/api/auth/login',{method:'POST',body:{account,password}});const cookie=r.headers.get('set-cookie')?.split(';')[0];const payload=await r.json();return{status:r.status,cookie,csrf:payload?.data?.csrf}}
 const owner=await login('owner','!preview-disabled!')
 assert.equal(owner.status,200);assert.ok(owner.cookie&&owner.csrf)
 const auth={cookie:owner.cookie,csrf:owner.csrf}

 await check('unauthenticated requests are denied and write requests require same-origin CSRF',async()=>{
  assert.equal((await request('/api/manage/articles')).status,401)
  assert.equal((await request('/api/manage/articles',{method:'POST',cookie:owner.cookie,body:{title:'x',content:'',classifyId:1,isDraft:true}})).status,403)
  assert.equal((await request('/api/manage/settings/blogTitle',{method:'PUT',cookie:owner.cookie,csrf:'wrong',body:{value:'x',isPublic:true}})).status,403)
  assert.equal((await request('/api/manage/links',{method:'POST',cookie:owner.cookie,csrf:owner.csrf,headers:{origin:'https://evil.invalid'},body:{name:'x',url:'https://example.invalid'}})).status,403)
 })

 await check('categories and tags can be created, edited, listed and deleted with validation',async()=>{
  let r=await json('/api/manage/taxonomy/categories',{method:'POST',body:{name:'验收分类',alias:'acceptance-cat',introduce:'用于验收',parentId:0},...auth});assert.equal(r.status,200,String(JSON.stringify(r.payload)));const cid=r.payload.data.id
  r=await json('/api/manage/taxonomy/categories',{...auth});assert.ok(Array.isArray(r.payload.data.rows)&&r.payload.data.rows.some(x=>x.id===cid&&x.alias==='acceptance-cat'))
  r=await json('/api/manage/taxonomy/categories/'+cid,{method:'PUT',body:{name:'验收分类改',alias:'acceptance-cat-2',introduce:'更新说明',parentId:0},...auth});assert.equal(r.status,200,String(JSON.stringify(r.payload)))
  r=await json('/api/manage/taxonomy/categories',{...auth});assert.ok(r.payload.data.rows.some(x=>x.id===cid&&x.name==='验收分类改'&&x.introduce==='更新说明'))
  const duplicate=await json('/api/manage/taxonomy/categories',{method:'POST',body:{name:'验收分类改',alias:'acceptance-cat-2',introduce:'',parentId:0},...auth});assert.equal(duplicate.status,409)
  r=await json('/api/manage/taxonomy/tags',{method:'POST',body:{name:'验收标签',alias:'acceptance-tag'},...auth});assert.equal(r.status,200);const tid=r.payload.data.id
  r=await json('/api/manage/taxonomy/tags',{...auth});assert.ok(r.payload.data.some(x=>x.id===tid))
  r=await json('/api/manage/taxonomy/tags/'+tid,{method:'PUT',body:{name:'验收标签改',alias:'acceptance-tag-2'},...auth});assert.equal(r.status,200)
  r=await json('/api/manage/taxonomy/tags/'+tid,{method:'DELETE',...auth});assert.equal(r.status,200)
  r=await json('/api/manage/taxonomy/categories/'+cid,{method:'DELETE',...auth});assert.equal(r.status,200)
  r=await json('/api/manage/taxonomy/tags',{...auth});assert.ok(!r.payload.data.some(x=>x.id===tid))
  r=await json('/api/manage/taxonomy/categories',{...auth});assert.ok(!r.payload.data.rows.some(x=>x.id===cid))
 })

 await check('friend links support images, visibility, edits and removal while public API exposes decoded URLs only',async()=>{
  const image='data:image/png;base64,iVBORw0KGgo='
  let r=await json('/api/manage/links',{method:'POST',body:{name:'验收友链',url:'https://example.invalid/path',description:'验收用',image,target:'_blank',visible:true},...auth});assert.equal(r.status,200,JSON.stringify(r.payload));const id=r.payload.data.id
  r=await json('/api/manage/links',{...auth});assert.equal(r.payload.data.find(x=>x.id===id).image,image)
  r=await request('/api/public/links');assert.equal(r.status,200);let publicLinks=(await r.json()).data;assert.equal(publicLinks.find(x=>x.id===id).image,image)
  r=await json('/api/manage/links/'+id,{method:'PUT',body:{name:'验收友链改',url:'https://example.invalid/new',description:'更新',image,target:'_self',visible:false},...auth});assert.equal(r.status,200)
  r=await request('/api/public/links');publicLinks=(await r.json()).data;assert.ok(!publicLinks.some(x=>x.id===id))
  r=await json('/api/manage/links/'+id,{method:'PUT',body:{name:'验收友链改',url:'https://example.invalid/new',description:'更新',image,target:'_blank',visible:true},...auth});assert.equal(r.status,200)
  r=await request('/api/public/links');publicLinks=(await r.json()).data;assert.ok(publicLinks.some(x=>x.id===id&&x.name==='验收友链改'))
  r=await json('/api/manage/links/'+id,{method:'DELETE',...auth});assert.equal(r.status,200)
  r=await json('/api/manage/links',{...auth});assert.ok(!r.payload.data.some(x=>x.id===id))
 })

 await check('navigation groups and nested menus can be created, updated, published and deleted',async()=>{
  let r=await json('/api/manage/menus?kind=group',{method:'POST',body:{name:'验收导航',mark:'acceptance-header'},...auth});assert.equal(r.status,200,JSON.stringify(r.payload));const gid=r.payload.data.id
  r=await json('/api/manage/menus',{method:'POST',body:{name:'验收菜单',url:'/archive',parentId:0,groupId:gid},...auth});assert.equal(r.status,200,JSON.stringify(r.payload));const mid=r.payload.data.id
  r=await json('/api/manage/menus',{method:'POST',body:{name:'验收子菜单',url:'/friend',parentId:mid,groupId:gid},...auth});assert.equal(r.status,200);const childId=r.payload.data.id
  r=await json('/api/manage/menus',{...auth});const group=r.payload.data.find(x=>x.id===gid);assert.ok(group&&group.menu.some(m=>m.id===mid&&m.children.some(c=>c.id===childId)))
  r=await json('/api/public/menu-headers?mark=acceptance-header');assert.equal(r.status,200);const publicMenus=r.payload.data;assert.ok(publicMenus.some(m=>m.id===mid&&m.children.some(c=>c.id===childId)))
  const cyclic=await json('/api/manage/menus/'+mid+'?kind=menu',{method:'PUT',body:{name:'验收菜单',url:'/archive',parentId:childId,groupId:gid},...auth});assert.equal(cyclic.status,400)
  r=await json('/api/manage/menus/'+mid+'?kind=menu',{method:'PUT',body:{name:'验收菜单改',url:'/friend',parentId:0,groupId:gid},...auth});assert.equal(r.status,200)
  r=await json('/api/public/menu-headers?mark=acceptance-header');assert.ok(r.payload.data.some(m=>m.id===mid&&m.name==='验收菜单改'&&m.url==='/friend'))
  r=await json('/api/manage/menus/'+mid+'?kind=menu',{method:'DELETE',...auth});assert.equal(r.status,200)
  r=await json('/api/public/menu-headers?mark=acceptance-header');assert.ok(!r.payload.data.some(m=>m.id===mid||m.id===childId))
  r=await json('/api/manage/menus/'+gid+'?kind=group',{method:'DELETE',...auth});assert.equal(r.status,200)
  r=await json('/api/manage/menus',{...auth});assert.ok(!r.payload.data.some(x=>x.id===gid))
 })

 await check('homepage featured slots persist and invalidate public content cache',async()=>{
  let r=await json('/api/manage/featured',{...auth});assert.equal(r.status,200);const before=r.payload.data.slots.find(x=>x.slot==='top')
  const next={slot:'top',articleId:before.articleId,asset:'/covers/code.svg',shortHeading:'验收推荐标题',badge:'验收徽标',enabled:true}
  r=await json('/api/manage/featured',{method:'PUT',body:next,...auth});assert.equal(r.status,200,JSON.stringify(r.payload))
  r=await json('/api/public/featured');assert.equal(r.status,200);assert.equal(r.payload.data.shortHeading,'验收推荐标题');assert.equal(r.payload.data.badge,'验收徽标');assert.equal(r.payload.data.asset,'/covers/code.svg')
  r=await json('/api/manage/featured',{...auth});const after=r.payload.data.slots.find(x=>x.slot==='top');assert.equal(after.badge,'验收徽标')
  assert.equal((await json('/api/manage/featured',{method:'PUT',body:{...next,badge:before.badge,shortHeading:before.shortHeading,asset:before.asset,enabled:Boolean(before.enabled)},...auth})).status,200)
 })

 await check('comments can be withdrawn, restored, pinned and deleted with public visibility reflected',async()=>{
  let r=await json('/api/manage/comments?status=approved',{...auth});assert.equal(r.status,200);assert.ok(r.payload.data.rows.length>=2);const c=r.payload.data.rows[0]
  r=await json('/api/manage/comments/'+c.id,{method:'PUT',body:{examine:false},...auth});assert.equal(r.status,200)
  r=await json('/api/public/comments?articleId='+c.articleId+'&pageIndex=1&pageSize=30');assert.ok(!r.payload.data.rows.some(x=>x.id===c.id))
  r=await json('/api/manage/comments/'+c.id,{method:'PUT',body:{examine:true,top:true},...auth});assert.equal(r.status,200)
  r=await json('/api/public/comments?articleId='+c.articleId+'&pageIndex=1&pageSize=30');assert.ok(r.payload.data.rows.some(x=>x.id===c.id))
  r=await json('/api/manage/comments/'+c.id,{method:'PUT',body:{top:false},...auth});assert.equal(r.status,200)
  r=await json('/api/manage/comments?status=all',{...auth});assert.equal(r.status,200);const before=r.payload.data;assert.ok(before.rows.length>=1)
  const leaf=before.rows.find(x=>!x.hasDescendants);assert.ok(leaf,'fixture should have a leaf comment to delete')
  r=await json('/api/manage/comments/'+leaf.id,{method:'DELETE',...auth});assert.equal(r.status,200)
  r=await json('/api/manage/comments?status=all',{...auth});assert.equal(r.payload.data.totalSize,before.totalSize-1);assert.ok(!r.payload.data.rows.some(x=>x.id===leaf.id))
  r=await json('/api/public/comments?articleId='+leaf.articleId+'&pageIndex=1&pageSize=30');assert.ok(!r.payload.data.rows.some(x=>x.id===leaf.id))
 })

 await check('profile nickname updates and account password rotation preserves the current session only',async()=>{
  let r=await json('/api/profile',{method:'PUT',body:{nickName:'验收站长'},...auth});assert.equal(r.status,200)
  r=await json('/api/manage/overview',{...auth});assert.equal(r.payload.data.profile.nickName,'验收站长')
  const nextPassword='New-fixture-password-2026!'
  r=await json('/api/auth/password',{method:'POST',body:{current:'!preview-disabled!',password:nextPassword,confirmPassword:nextPassword},...auth});assert.equal(r.status,200,JSON.stringify(r.payload));const rotated=r.payload.data.csrf;assert.ok(rotated&&rotated!==owner.csrf)
  assert.equal((await request('/api/manage/overview',{cookie:owner.cookie,csrf:rotated})).status,401)
  assert.equal((await login('owner','!preview-disabled!')).status,401)
  const fresh=await login('owner',nextPassword);assert.equal(fresh.status,200);assert.ok(fresh.cookie&&fresh.csrf)
  r=await json('/api/manage/overview',{cookie:fresh.cookie,csrf:fresh.csrf});assert.equal(r.status,200);assert.equal(r.payload.data.profile.nickName,'验收站长')
  const changed=await json('/api/auth/password',{method:'POST',body:{current:'wrong-current-password',password:'Another-long-password-2026!',confirmPassword:'Another-long-password-2026!'},cookie:fresh.cookie,csrf:fresh.csrf});assert.equal(changed.status,400)
 })

 await check('encrypted backup verification requires owner CSRF and validates the downloaded snapshot',async()=>{
  const fresh=await login('owner','New-fixture-password-2026!');assert.equal(fresh.status,200)
  const bad=await request('/api/manage/backup',{cookie:fresh.cookie});assert.equal(bad.status,403)
  const raw=await request('/api/manage/backup',{cookie:fresh.cookie,csrf:fresh.csrf});assert.equal(raw.status,200);const bytes=Buffer.from(await raw.arrayBuffer());assert.equal(bytes.subarray(0,12).toString(),'N0TSBACKUP01');assert.ok(bytes.length>4096)
  const verify=await json('/api/manage/backup-verify',{method:'POST',body:{data:Array.from(bytes)},cookie:fresh.cookie,csrf:fresh.csrf});assert.equal(verify.status,200,JSON.stringify(verify.payload));assert.equal(verify.payload.data.valid,true)
  const tampered=Buffer.from(bytes);tampered[tampered.length-1]^=1
  const invalid=await json('/api/manage/backup-verify',{method:'POST',body:{data:Array.from(tampered)},cookie:fresh.cookie,csrf:fresh.csrf});assert.equal(invalid.status,400)
  const logout=await json('/api/auth/logout',{method:'POST',body:{},cookie:fresh.cookie,csrf:fresh.csrf});assert.equal(logout.status,200)
  assert.equal((await json('/api/manage/overview',{cookie:fresh.cookie,csrf:fresh.csrf})).status,401)
 })
 console.log('Management API checks:',passed,'passed')
}catch(e){console.error(e.stack||e.message);console.error(log.slice(-1600).replaceAll('!preview-disabled!','[redacted]'));process.exitCode=1}
finally{server.kill();if(server.exitCode===null)await once(server,'exit').catch(()=>{});rmSync(scratch,{recursive:true,force:true})}
