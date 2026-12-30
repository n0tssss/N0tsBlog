// Production-mode (not preview-fixture) persistence acceptance on a fresh temporary SQLite file.
// Verifies first-run owner initialization, authenticated writes to settings/articles, comments stored
// in SQLite, and that a full process restart serves the same data to anonymous SSR/API readers.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),scratch=mkdtempSync(join(tmpdir(),'n0ts-persistence-')),dbPath=join(scratch,'blog.sqlite')
const port=await new Promise(ok=>{const s=createServer();s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>ok(p))})}),base=`http://127.0.0.1:${port}`
const ownerEmail='owner-persistence@example.test',ownerPassword='Temp-production-owner-passphrase-2026!',backupSecret='test-only-production-persistence-secret-32chars'
let passed=0
function wait(ms){return new Promise(r=>setTimeout(r,ms))}
async function start(initialize){
 const env={...process.env,PORT:String(port),HOST:'127.0.0.1',NODE_ENV:'production',NUXT_DATABASE_PATH:dbPath,NUXT_SITE_URL:base,NUXT_BACKUP_SECRET:backupSecret,NODE_NO_WARNINGS:'1',NUXT_ADMIN_INITIALIZE:initialize?'1':undefined,NUXT_ADMIN_EMAIL:initialize?ownerEmail:undefined,NUXT_ADMIN_PASSWORD:initialize?ownerPassword:undefined,NUXT_ADMIN_ACCOUNT:undefined,NODE_NO_WARNINGS:'1'}
 delete env.NITRO_PRESET
 const proc=spawn(process.execPath,[join(root,'.output/server/index.mjs')],{cwd:root,env,stdio:['ignore','ignore','pipe']});let log='';proc.stderr.on('data',d=>log+=d.toString());proc.on('exit',(code,signal)=>{if(code!==0&&code!==null)log+=`\nexit ${code} ${signal}`});process.__persistLog=()=>log
 for(let i=0;;i++){try{if((await fetch(base+'/api/public/config')).ok)return proc}catch{}if(i>150||proc.exitCode!==null)throw Error('Production server did not start: '+log.slice(-1900));await wait(100)}
}
async function stop(proc){if(proc.exitCode===null){proc.kill();await once(proc,'exit').catch(()=>{})}await wait(220)}
const read=async r=>{const t=await r.text();try{return JSON.parse(t)}catch{return t}}
let proc
try{
 proc=await start(true)
 const initial=await (await fetch(base+'/api/public/config')).json();assert.equal(initial.code,200);assert.equal(initial.data.config.blogTitle,'N0ts Blog');assert.equal((await (await fetch(base+'/api/public/articles')).json()).data.totalSize,0)
 let login=await fetch(base+'/api/auth/login',{method:'POST',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify({account:'owner',password:ownerPassword})});assert.equal(login.status,200);const cookie=login.headers.get('set-cookie').split(';')[0],csrf=(await login.json()).data.csrf;const auth={origin:base,cookie,'x-blog-csrf':csrf,'content-type':'application/json'}
 const put=await fetch(base+'/api/manage/settings/blogTitle',{method:'PUT',headers:auth,body:JSON.stringify({value:'持久化验收博客',isPublic:true})});assert.equal(put.status,200,JSON.stringify(await read(put)))
 const created=await fetch(base+'/api/manage/articles',{method:'POST',headers:auth,body:JSON.stringify({title:'来自 SQLite 的持久化文章',content:'<h2>数据库正文标题</h2><p>重启之后，这段正文仍应出现在分享链接的 SSR 页面里。</p>',introduction:'数据库持久化摘要',classifyId:1,isDraft:false,publish:true})});const createdBody=await read(created);assert.equal(created.status,200,JSON.stringify(createdBody));const artifactId=createdBody.data?.id;assert.ok(Number.isInteger(artifactId)&&artifactId>0,JSON.stringify(createdBody))
 await stop(proc);proc=null
 // Add a comment directly to the persistent database (synthetic fixture row), as imported old comment data would be.
 const sqlite=new DatabaseSync(dbPath);const now=new Date().toISOString();sqlite.prepare("INSERT INTO comments(articleId,commentId,content,nickName,email,headImage,examine,createTime,ip,agent) VALUES(?,?,?,?,?,?,?,?,?,?)").run(artifactId,0,'这是一条保存在 SQLite 的跨重启评论','旧站访客','legacy@example.invalid','/avatars/mint.svg',1,now,'','');sqlite.close()
 const beforeRestartLog=process.__persistLog()
 // Second process: no NUXT_ADMIN_INITIALIZE/email/password env at all.
 proc=await start(false)
 const cfg=await (await fetch(base+'/api/public/config')).json();assert.equal(cfg.data.config.blogTitle,'持久化验收博客');assert.doesNotMatch(JSON.stringify(cfg),/password|backupSecret|smtp/i)
 passed++;console.log('PASS production initialization/writes persisted and init env removed on restart')
 const bad=await fetch(base+'/api/auth/login',{method:'POST',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify({account:'owner',password:'!preview-disabled!'})});assert.equal(bad.status,401);assert.equal((await fetch(base+'/api/public/articles/999')).status,404)
 const article=await (await fetch(base+'/api/public/articles/'+artifactId)).json();assert.equal(article.code,200);assert.equal(article.data.title,'来自 SQLite 的持久化文章');assert.match(article.data.content,/重启之后，这段正文仍应出现在分享链接的 SSR 页面里/);assert.equal(article.data.introduction,'数据库持久化摘要')
 const comments=await (await fetch(base+'/api/public/comments?articleId='+artifactId+'&pageIndex=1&pageSize=30')).json();assert.equal(comments.code,200);assert.equal(comments.data.totalSize,1);assert.equal(comments.data.rows[0].content,'这是一条保存在 SQLite 的跨重启评论');assert.equal(comments.data.rows[0].nickName,'旧站访客')
 const home=await fetch(base+'/'),homeHtml=await home.text();assert.equal(home.status,200);assert.match(homeHtml,/<title>[^<]*持久化验收博客/);assert.match(homeHtml,/来自 SQLite 的持久化文章/);assert.match(homeHtml,/数据库持久化摘要/)
 const sharedSsr=await fetch(base+'/'+artifactId+'.html'),articleHtml=await sharedSsr.text();assert.equal(sharedSsr.status,200);assert.match(articleHtml,/<title>[^<]*来自 SQLite 的持久化文章/);assert.match(articleHtml,/重启之后，这段正文仍应出现在分享链接的 SSR 页面里/)
 const relogin=await fetch(base+'/api/auth/login',{method:'POST',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify({account:'owner',password:ownerPassword})});assert.equal(relogin.status,200);const cookie2=relogin.headers.get('set-cookie').split(';')[0],csrf2=(await relogin.json()).data.csrf;const overview=await (await fetch(base+'/api/manage/overview',{headers:{cookie:cookie2,'x-blog-csrf':csrf2}})).json();assert.equal(overview.code,200);assert.equal(overview.data.profile.email,ownerEmail);assert.equal(overview.data.profile.account,'owner');assert.equal(overview.data.stats.published>=1,true)
 await stop(proc);proc=null
 const db=new DatabaseSync(dbPath,{readOnly:true});assert.equal(db.prepare('SELECT count(*) AS n FROM articles').get().n,1);assert.equal(db.prepare('SELECT count(*) AS n FROM comments').get().n,1);const user=db.prepare("SELECT account,email,password FROM users WHERE roleId=1").get();assert.equal(user.account,'owner');assert.equal(user.email,ownerEmail);assert.match(user.password,/^scrypt\$/);assert.ok(!user.password.includes(ownerPassword));assert.equal(db.prepare("SELECT value FROM configures WHERE name='blogTitle'").get().value,'持久化验收博客');db.close()
 passed++;console.log('PASS anonymous API and SSR on restart serve article, comment, settings from the persistent production SQLite database');console.log('Persistence checks:',passed,'passed')
}catch(e){console.error(e.stack||e.message);console.error((process.__persistLog?.()||'').slice(-1900).replaceAll(ownerPassword,'[redacted]').replaceAll('!preview-disabled!','[redacted]'));process.exitCode=1}
finally{if(proc){await stop(proc)}rmSync(scratch,{recursive:true,force:true})}
