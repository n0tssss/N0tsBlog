// Isolated round trip for the core data services. No production DB or SMTP is read.
import {openDatabase} from '../server/database/connection.ts'
import {seedPreview} from '../server/database/seed.ts'
import {saveArticle,dashboardStats,profile,revisions,restoreRevision,removeArticles} from '../server/repositories/manage.ts'
import {publicArticle,publicArticles,publicComments,publicViews} from '../server/repositories/public.ts'
import {postPublicComment} from '../server/repositories/comments.ts'
import {saveTaxonomy} from '../server/repositories/manage.ts'
import {hashPassword} from '../server/utils/security.ts'
import assert from 'node:assert/strict'
const config={backupSecret:'integration-fixture-only-key-not-used-for-deployment',trustProxy:false,smtpUrl:'',smtpPassword:'',smtpFrom:'',public:{siteUrl:'http://127.0.0.1:3000'}}
;(globalThis as any).useRuntimeConfig=()=>config
process.env.NITRO_PRESET='preview-fixture'
const db=openDatabase(':memory:');try{
 seedPreview(db)
 const viewer=profile(db,{id:1,role:1});assert.equal(viewer.role,1)
 const data={title:'迁移验收草稿',content:'<p>第一版正文</p>',introduction:'',classifyId:1,tagIds:[1,2],isDraft:true,pageName:'roundtrip-draft',seoTitle:'',seoDescription:'',coverAlt:'',password:''}
 const id=saveArticle(db,viewer,data)
 assert.equal(publicArticle(db,String(id)),undefined)
 assert.equal(publicArticles(db,{title:'迁移验收'}).totalSize,0)
 const edit={...data,content:'<p>第二版正文</p>',publish:true,isDraft:false}
 saveArticle(db,viewer,edit,id)
 const article=publicArticle(db,String(id));assert.match(article?.content??'',/第二版正文/);assert.equal(publicArticles(db,{title:'迁移验收'}).totalSize,1);assert.equal(publicArticles(db,{title:'日常'}).totalSize,1)
 assert.ok(publicViews(db,id),true);assert.equal(publicArticle(db,String(id))!.views,article!.views+1)
 const history=revisions(db,viewer,id);assert.equal(history.length,1);restoreRevision(db,viewer,id,history[0].id);assert.match(publicArticle(db,String(id))!.content,/第一版正文/)
 // Comments without an approved email grant must not bypass moderation.
 // The H3 handler translates an anonymous request into its API error envelope;
 // assert the rejection instead of silently treating a false status as success.
 await assert.rejects(()=>postPublicComment(db,{method:'POST',path:'/api/reader/comments',context:{client:false,ip:'127.0.0.1'},node:{req:{headers:{},socket:{remoteAddress:'127.0.0.1'}}},headers:{},getHeader(){return 'http://127.0.0.1:3000'},getRequestHeader(){return undefined},getRequestIP(){return '127.0.0.1'}},{articleId:id,email:'test@example.invalid',nickName:'测试',content:'评论'}),{status:503,code:'MAIL_UNAVAILABLE'})
 assert.equal(publicComments(db,String(id),{pageIndex:1,pageSize:30}).rows[0],undefined,'A denied comment must not enter a public listing')
 const newTag=saveTaxonomy(db,'tag',{name:'新标签',alias:'new-tag'});assert.ok(newTag>0)
 const cat=saveTaxonomy(db,'category',{name:'分类',alias:'extra',intro:'分类描述',parentId:0});assert.ok(cat>0)
 removeArticles(db,viewer,[id]);assert.equal(publicArticles(db,{title:'迁移验收'}).totalSize,0)
 console.log('Core round trip passed:',dashboardStats(db,viewer).published,'published fixtures')
}finally{db.close()}
