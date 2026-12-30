import { mkdirSync, readFileSync, existsSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { randomBytes } from 'node:crypto'
import { hashPassword, hashToken } from './security'
import { databasePath } from '../database/connection'
import { execFileSync } from 'node:child_process'
let initialized=false
export const runtimeSecrets=new WeakMap<object,string>()
/** Bootstrap a clean installation only. Recovery rotates password and sessions. */
export function prepareWorkspace(){
 const db=useDb(),config=useRuntimeConfig()
 if(!runtimeSecrets.has(config)&&config.backupSecret)runtimeSecrets.set(config,String(config.backupSecret));
 if(!(process as any).__n0tsWorkspaceReady){
  const file=config.databasePath!==':memory:'?resolve(databasePath(config.databasePath||'.data/blog.sqlite')):undefined
  if(!config.backupSecret){
   const path=(file?dirname(file):resolve('.data'))+'/runtime.secret'
   if(config.databasePath!==':memory:')mkdirSync(dirname(path),{recursive:true})
   if(!existsSync(path)){
    if(config.databasePath===':memory:'&&process.env.NITRO_PRESET!=='preview-fixture')throw new Error('内存数据库需要 NUXT_BACKUP_SECRET，预览夹具除外')
    writeFileSync(path,randomBytes(32).toString('base64url'),{encoding:'utf8',mode:384,flag:'wx'})
    if(process.platform==='win32'){try{execFileSync('icacls',[path,'/inheritance:r','/grant:r',`${process.env.USERNAME}:F`],{stdio:'ignore'})}catch{}}
   }
   runtimeSecrets.set(config,readFileSync(path,'utf8').trim())
   // Do not mutate process.env: the same browser session may also serve an
   // unrelated Nuxt app in this process, such as a deployment control panel.
  }
  ;(process as any).__n0tsWorkspaceReady=true
 }
 const front=process.env.NUXT_ADMIN_PASSWORD,addr=process.env.NUXT_ADMIN_EMAIL?.trim().toLowerCase(),account=process.env.NUXT_ADMIN_ACCOUNT?.trim()||'owner',reset=process.env.NUXT_ADMIN_RESET
 if(reset&&!front&&!db.get('SELECT id FROM users WHERE roleId=1'))throw new Error('NUXT_ADMIN_RESET 需要同时提供新密码 NUXT_ADMIN_PASSWORD')
 if(front && addr && (process.env.NUXT_ADMIN_INITIALIZE==='1'||reset)){
  if(front.length<12||front.length>128||!/^[^\s@]+@[^\s@]+$/.test(addr)||addr.length>180)throw new Error('管理员初始密码至少 12 位，管理员邮箱需有效')
  if(!db.get('SELECT id FROM users LIMIT 1')){
   if(process.env.NUXT_ADMIN_INITIALIZE!=='1')throw new Error('没有可重置的站长账号，请先设置 NUXT_ADMIN_INITIALIZE=1')
   db.tx(()=>{
    db.run('INSERT INTO users(account,password,nickName,email,roleId) VALUES(?,?,?,?,1)',account,hashPassword(front),process.env.NUXT_ADMIN_NAME||'N0ts',addr)
    const defaults={blogTitle:'N0ts Blog',blogSubTitle:'把思考留给时间',description:'记录代码、产品与生活里的灵感。',keywords:'N0ts,个人博客',createTime:'2017-12-16',favicon:'/favicon.ico',adminName:process.env.NUXT_ADMIN_NAME||'N0ts',adminHead:'/avatars/n0ts.svg',adminDescription:'认真记录，认真生活。',articleIntroductionNum:'100',adminMail:addr,themeColor:'#5fb4f1',beian:'',beianLink:'https://beian.miit.gov.cn/',footerCode:''}
    for(const [name,value] of Object.entries(defaults))db.run('INSERT OR IGNORE INTO configures(name,introduce,value,isPublic) VALUES(?,?,?,?)',name,name,value,name==='articleIntroductionNum'||name==='adminMail'?0:1)
    db.run("INSERT OR IGNORE INTO article_classify(id,name,alias,introduce,parentId) VALUES(1,'随笔','notes','记录生活和想法',0)")
    db.run("INSERT OR IGNORE INTO menu_group(id,name,mark) VALUES(1,'页首导航','header'),(2,'页脚导航','footer')")
    db.run("INSERT OR IGNORE INTO menus(groupId,name,url,parentId) VALUES(1,'首页','/',0),(1,'归档','/archive',0),(2,'回到首页','/',0)")
   })
  }
 }
 if(reset&&!initialized&&front&&front.length>=12){
  if(!db.get('SELECT id FROM users WHERE roleId=1'))throw new Error('没有可重置的站长账号，请先初始化')
  const now=Date.now(),token=hashToken(`owner-recovery:${account}:${reset}`)
  db.tx(()=>{
   db.run('UPDATE users SET password=?,passwordVersion=passwordVersion+1 WHERE account=? AND roleId=1',hashPassword(front),account)
   db.run('UPDATE sessions SET revoked=1 WHERE userId IN (SELECT id FROM users WHERE account=? AND roleId=1)',account)
   db.run("INSERT OR IGNORE INTO challenges(id,tokenHash,purpose,subject,userId,codeHash,expiresAt) VALUES(?,?,?,?,?,?,?)",token,token,'owner-reset',account,0,token,now+600_000)
  });initialized=true
 }
}
