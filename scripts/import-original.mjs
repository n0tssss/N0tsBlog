#!/usr/bin/env node
// Read the original N0tsBlog MySQL database through a read-only transaction and
// materialize a separate SQLite file for this standalone Nuxt application.
// The source server is never modified. Existing destination files are never
// overwritten unless --replace is explicitly supplied (a .previous backup is kept).
//
// Usage: npm run db:import-original -- .data/blog.sqlite
// Connection defaults come from the original repository's application.yml;
// LEGACY_MYSQL_HOST/PORT/DATABASE/USER/PASSWORD may override them via environment.
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { createRequire } from 'node:module'
import { createConnection } from 'mysql2/promise'
import { openDatabase } from '../server/database/connection.ts'
const args=process.argv.slice(2),replace=args.includes('--replace'),targetArg=args.find(a=>!a.startsWith('--')),target=resolve(targetArg||'.data/blog.sqlite')
if(existsSync(target)&&!replace){console.error('目标数据库已存在；为避免覆盖真实数据，请先备份，或显式传入 --replace（会保留 .previous 备份）。');process.exit(1)}
const legacyPath=resolve('../n0tssss/N0tsBlog/src/main/resources/application.yml');const yaml=existsSync(legacyPath)?readFileSync(legacyPath,'utf8'):''
const match=yaml.match(/jdbc:p6spy:mysql:\/\/([^/]+)\/([^?]+)/)
const yamlValue=key=>yaml.match(new RegExp('^\\s*'+key+':\\s*(.+)$','m'))?.[1].trim()
const host=process.env.LEGACY_MYSQL_HOST||match?.[1].split(':')[0],port=Number(process.env.LEGACY_MYSQL_PORT||match?.[1].split(':')[1]||3306),database=process.env.LEGACY_MYSQL_DATABASE||match?.[2],user=process.env.LEGACY_MYSQL_USER||yamlValue('username'),password=process.env.LEGACY_MYSQL_PASSWORD||yamlValue('password')?.replace(/^['"]|['"]$/g,'')
if(!host||!database||!user||!password){console.error('缺少只读源库连接参数。');process.exit(1)}
const temporary=target+'.importing',cost=Date.now();for(const p of [temporary,temporary+'-wal',temporary+'-shm'])rmSync(p,{force:true})
let source,db
const summary={}
function iso(value){if(value===null||value===undefined||value==='')return value??null;if(value.startsWith('0000-00-00'))return null;const parsed=typeof value==='string'?new Date(value.replace(' ','T')+'+08:00'):new Date(value);if(Number.isNaN(parsed.getTime()))throw Error('无法解析源库时间字段');return parsed.toISOString()}
function decodeAlias(value,id){
 if(value===null||value===undefined||value==='')return `legacy-${id}`
 let text=String(value)
 // Some old editor versions percent-encoded tags repeatedly and then cut the
 // alias at 64 characters, leaving an incomplete trailing escape. Decode the
 // complete prefix without ever treating an invalid % sequence as a route.
 for(let round=0;round<3;round++){
  const before=text;let candidate=text.replace(/%+(?![0-9a-f]{2})/gi,'')
  for(let guard=0;guard<5;guard++){
   try{text=decodeURIComponent(candidate);break}
   catch{const shortened=candidate.replace(/%[0-9a-f]{0,2}$/i,'');if(shortened===candidate)break;candidate=shortened}
  }
  if(text===before||!/%[0-9a-f]{2}/i.test(text))break
 }
 return text||`legacy-${id}`
}
function assertUnique(rows,key,label){const seen=new Set(),duplicates=[];for(const row of rows){const k=key?row[key]:row;if(seen.has(k))duplicates.push(k);seen.add(k)}if(duplicates.length)throw Error(`${label} 存在冲突 ${duplicates.length} 项`) }
try{
 for(let attempt=1;attempt<=5;attempt++){
  try{source=await createConnection({host,port,user,password,database,connectTimeout:12000,charset:'utf8mb4',dateStrings:true});break}
  catch(error){if(attempt===5||!['ETIMEDOUT','ECONNRESET','PROTOCOL_CONNECTION_LOST','EPIPE'].includes(error.code))throw error;await new Promise(resolve=>setTimeout(resolve,1200*attempt))}
 }
 await source.query('START TRANSACTION READ ONLY')
 const read=async sql=>(await source.query(sql))[0]
 const [sourceUsers,configs,categories,rawTags,articles,relations,comments,links,groups,menus,roles,logCountRow]=await Promise.all(['SELECT * FROM users ORDER BY id','SELECT * FROM configures ORDER BY id','SELECT * FROM article_classify ORDER BY id','SELECT * FROM article_tag ORDER BY id','SELECT * FROM articles ORDER BY id','SELECT article_id AS articleId,tag_id AS tagId FROM article_mid_tag ORDER BY article_id,tag_id','SELECT * FROM comments ORDER BY id','SELECT * FROM links ORDER BY id','SELECT * FROM menu_group ORDER BY id','SELECT * FROM menus ORDER BY id','SELECT * FROM role ORDER BY id','SELECT count(*) AS n FROM logs'].map(read)).catch(async e=>{await source.query('ROLLBACK');throw e})
 await source.query('ROLLBACK')
 // ---------- normalize in memory and enforce destination invariants before writing ----------
 const users=sourceUsers.map(u=>({id:u.id,account:String(u.account),password:String(u.password),headImage:u.head_image||'',nickName:u.nick_name||'',email:u.email||'',url:u.url||'',introduce:u.introduce||'',roleId:u.role_id,registerTime:iso(u.register_time),passwordVersion:0}))
 if(users.filter(u=>u.roleId===1).length!==1)throw Error('源库应有且仅有一名站长账号');assertUnique(users,'account','用户账号');assertUnique(users,'email','用户邮箱')
 const configRows=configs.map(c=>({id:c.id,name:c.name==='footeCode'?'footerCode':c.name,introduce:c.introduce||'',value:c.value??'',isPublic:c.is_public?1:0}))
 const configDefaults=[['commentsDefaultApproved','已审核访客主题自动通过','1',0],['commentsRequireEmail','评论需要验证邮箱','0',0],['smtp','发信配置','',0]]
 for(const [name,introduce,value,isPublic] of configDefaults)if(!configRows.some(c=>c.name===name))configRows.push({name,introduce,value:String(value),isPublic})
 assertUnique(configRows,'name','配置项');summary.configRenamed={footeCode:'footerCode'}
 const classes=categories.map(c=>({id:c.id,name:c.name,alias:c.alias,introduce:c.introduce||'',parentId:c.parent_id||0}));assertUnique(classes,'name','分类名称');assertUnique(classes,'alias','分类别名')
 const validClass=new Set(classes.map(c=>c.id)),fallbackClass=classes[0]?.id
 if(!fallbackClass)throw Error('源库缺少默认分类')
 const tags=rawTags.map(t=>({id:t.id,name:t.name,alias:decodeAlias(t.alias,t.id)}));assertUnique(tags,'id','标签编号');assertUnique(tags,'name','标签名称');assertUnique(tags,'alias','标签别名（解码后）')
 const validUsers=new Set(users.map(u=>u.id)),validTags=new Set(tags.map(t=>t.id))
 const remapped=[];const articleRows=articles.map(a=>{let classifyId=a.classify_id;if(!validClass.has(classifyId)){remapped.push({id:a.id,from:classifyId,to:fallbackClass});classifyId=fallbackClass}const created=iso(a.create_time),updated=iso(a.update_time)||created;return{id:a.id,title:a.title.trim(),content:a.content??'',images:String(a.images??'').trim().replace(/^,|,$/g,''),introduction:a.introduction??'',author:a.author,views:Math.max(0,Number(a.views)||0),isDraft:a.is_draft?1:0,pageName:String(a.page_name??'').trim()||null,password:a.password??'',classifyId,createTime:created,updateTime:updated,publishedAt:a.is_draft?null:created,publishRequested:0,seoTitle:'',seoDescription:'',coverAlt:''}})
 assertUnique(articleRows,'id','文章编号');assertUnique(articleRows,'title','文章标题');const slugs=articleRows.filter(a=>a.pageName);assertUnique(slugs,'pageName','文章别名');for(const a of articleRows)if(!a.title||!validUsers.has(a.author))throw Error('文章缺少标题或作者无效：'+a.id)
 const validArticles=new Set(articleRows.map(a=>a.id));const tagRelations=relations.filter(r=>validArticles.has(r.articleId)&&validTags.has(r.tagId));assertUnique(tagRelations.map(r=>`${r.articleId}:${r.tagId}`),undefined,'标签关联');summary.skippedOrphanTagLinks=relations.length-tagRelations.length
 // commentId is the direct parent comment id (0 for roots); orphaned comments cannot be attached in the normalized schema.
 let validComments=comments.filter(c=>validArticles.has(c.article_id));const parentMap=new Map(comments.map(c=>[c.id,c]));validComments=validComments.filter(c=>c.comment_id===0||(parentMap.has(c.comment_id)&&parentMap.get(c.comment_id).article_id===c.article_id));summary.skippedOrphanComments=comments.length-validComments.length
 const commentRows=validComments.map(c=>({id:c.id,articleId:c.article_id,commentId:c.comment_id||0,content:c.content??'',userId:c.user_id&&validUsers.has(c.user_id)?c.user_id:null,nickName:c.nick_name||'访客',headImage:c.head_image||'',email:c.email||'',url:c.url||'',ip:c.ip||'',agent:c.agent||'',createTime:iso(c.create_time),examine:c.examine?1:0,top:c.top?1:0}));assertUnique(commentRows,'id','评论编号')
 // Original Java exposes rows where visible=false (`eq(Links::getVisible,false)`),
 // so its boolean is inverted relative to this rewrite's visible=1 convention.
 const linkRows=links.map(l=>({id:l.id,name:l.name,url:l.url,description:l.description||'',image:l.image||'',target:l.target||'_blank',visible:l.visible?0:1,createTime:iso(l.create_time)}));assertUnique(linkRows,'id','友链编号')
 const groupRows=groups.map(g=>({id:g.id,name:g.name,mark:g.mark,createdTime:iso(g.created_time)}));assertUnique(groupRows,'id','菜单组编号');assertUnique(groupRows,'mark','菜单组标识')
 const groupById=new Map(groupRows.map(g=>[g.id,g.id])),parentById=new Map(menus.map(m=>[m.id,m]));let normalizedGroups=0
 const menuRows=menus.map(m=>{let groupId=m.group_id;if(!groupById.has(groupId)){const parent=parentById.get(m.parent_id);if(parent&&groupById.has(parent.group_id)){groupId=parent.group_id;normalizedGroups++}}return{id:m.id,groupId,name:m.name,url:m.url??'',parentId:m.parent_id||0,createdTime:iso(m.created_time)}});assertUnique(menuRows,'id','菜单编号');assertUnique(menuRows,'name','菜单名称')
 // ---------- materialize destination in one transaction ----------
 db=openDatabase(temporary)
 db.tx(()=>{
  for(const u of users)db.run('INSERT INTO users(id,account,password,headImage,nickName,email,url,introduce,roleId,registerTime,passwordVersion) VALUES(?,?,?,?,?,?,?,?,?,?,?)',u.id,u.account,u.password,u.headImage,u.nickName,u.email,u.url,u.introduce,u.roleId,u.registerTime,u.passwordVersion)
  for(const c of configRows)db.run('INSERT INTO configures(id,name,introduce,value,isPublic) VALUES(?,?,?,?,?)',c.id??null,c.name,c.introduce,c.value,c.isPublic)
  for(const c of classes)db.run('INSERT INTO article_classify(id,name,alias,introduce,parentId) VALUES(?,?,?,?,?)',c.id,c.name,c.alias,c.introduce,c.parentId)
  for(const t of tags)db.run('INSERT INTO article_tag(id,name,alias) VALUES(?,?,?)',t.id,t.name,t.alias)
  for(const a of articleRows)db.run('INSERT INTO articles(id,title,content,images,introduction,author,views,isDraft,pageName,password,classifyId,createTime,updateTime,publishedAt,publishRequested,seoTitle,seoDescription,coverAlt) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',a.id,a.title,a.content,a.images,a.introduction,a.author,a.views,a.isDraft,a.pageName,a.password,a.classifyId,a.createTime,a.updateTime,a.publishedAt,a.publishRequested,a.seoTitle,a.seoDescription,a.coverAlt)
  for(const r of tagRelations)db.run('INSERT INTO article_mid_tag(articleId,tagId) VALUES(?,?)',r.articleId,r.tagId)
  for(const c of commentRows)db.run('INSERT INTO comments(id,articleId,commentId,content,userId,nickName,headImage,email,url,ip,agent,createTime,examine,top) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)',c.id,c.articleId,c.commentId,c.content,c.userId,c.nickName,c.headImage,c.email,c.url,c.ip,c.agent,c.createTime,c.examine,c.top)
  for(const l of linkRows)db.run('INSERT INTO links(id,name,url,description,image,target,visible,createTime) VALUES(?,?,?,?,?,?,?,?)',l.id,l.name,l.url,l.description,l.image,l.target,l.visible,l.createTime)
  for(const g of groupRows)db.run('INSERT INTO menu_group(id,name,mark,createdTime) VALUES(?,?,?,?)',g.id,g.name,g.mark,g.createdTime)
  for(const m of menuRows)db.run('INSERT INTO menus(id,groupId,name,url,parentId,createdTime) VALUES(?,?,?,?,?,?)',m.id,m.groupId,m.name,m.url,m.parentId,m.createdTime)
 })
 const tableCounts={roles:['role',roles.length],users:['users',users.length],configures:['configures',configRows.length],article_classify:['article_classify',classes.length],article_tag:['article_tag',tags.length],articles:['articles',articleRows.length],article_mid_tag:['article_mid_tag',tagRelations.length],comments:['comments',commentRows.length],links:['links',linkRows.length],menu_group:['menu_group',groupRows.length],menus:['menus',menuRows.length]}
 // Independent consistency verification of the generated file.
 const integrity=db.get('PRAGMA integrity_check')?.integrity_check,foreign=db.all('PRAGMA foreign_key_check')
 if(integrity!=='ok'||foreign.length)throw Error('导入副本完整性/外键检查失败')
 for(const [table,[label,expected]] of Object.entries(tableCounts)){const actual=db.get(`SELECT count(*) AS n FROM ${table}`).n;if(actual!==expected)throw Error(`${label} 记录数不一致 ${actual}/${expected}`)}
 const publicCount=db.get('SELECT count(*) AS n FROM articles WHERE isDraft=0')?.n??0
 if(publicCount!==articles.filter(a=>!a.is_draft).length)throw Error('公开文章计数不一致')
 summary.source={server:'MySQL',database,roles:roles.length,counts:{roles:roles.length,users:sourceUsers.length,configures:configs.length,article_classify:categories.length,article_tag:rawTags.length,articles:articles.length,article_mid_tag:relations.length,comments:comments.length,links:links.length,menu_group:groups.length,menus:menus.length}}
 summary.imported={counts:Object.fromEntries(Object.entries(tableCounts).map(([table,[label]])=>[label,db.get(`SELECT count(*) AS n FROM ${table}`).n])),publicArticles:publicCount,administrator:{account:users.find(u=>u.roleId===1).account,hashScheme:users.find(u=>u.roleId===1).password.startsWith('$2')?'bcrypt (upgrades to scrypt on first login)':'other'}}
 summary.normalized={remappedMissingCategories:remapped,menuChildrenAttachedToParentGroup:normalizedGroups,decodedLegacyTagAliases:tags.filter((t,i)=>t.alias!==rawTags[i].alias).length,appendedTargetSettings:configDefaults.map(d=>d[0]),originalVisibleFalseLinksShownInRewrite:linkRows.filter(l=>l.visible===1).length}
 summary.skipped={oldAdminLogs:logCountRow[0]?.n??0,oldSessions:'not imported',unrelatedTestVariants:'not imported',orphanTagLinks:summary.skippedOrphanTagLinks,orphanComments:summary.skippedOrphanComments}
 db.checkpoint();db.close();db=null
 let backup=null;if(existsSync(target)){backup=target+'.previous';for(const p of [backup,backup+'-wal',backup+'-shm'])rmSync(p,{force:true});for(const suffix of ['', '-wal', '-shm'])if(existsSync(target+suffix))renameSync(target+suffix,backup+suffix)}
 renameSync(temporary,target)
 summary.detail={target,backup,elapsedMs:Date.now()-cost,verifiedIntegrity:integrity}
 const reportPath=resolve(dirname(target),'original-import-report.json');writeFileSync(reportPath,JSON.stringify({generatedAt:new Date().toISOString(),...summary},null,2))
 console.log('REAL ORIGINAL DATA IMPORTED:',target);console.log(JSON.stringify(summary,null,2))
}catch(e){try{db?.close?.()}catch{}for(const p of [temporary,temporary+'-wal',temporary+'-shm'])rmSync(p,{force:true});console.error('IMPORT FAILED:',e.code||'',e.message,process.env.IMPORT_DEBUG?e.stack:'');process.exitCode=1}finally{try{await source?.end?.()}catch{}}
