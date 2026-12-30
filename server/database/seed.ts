import type { DB } from './connection'
import { hashPassword } from '../utils/security'

export const ROLE = { OWNER: 1, ADMIN: 2, AUTHOR: 3 } as const

/** Only first-run content. No published public site is fabricated in production. */
export function seedPreview(db: DB) {
 if(process.env.NITRO_PRESET!=='preview-fixture')throw new Error('Example data is unavailable outside preview-fixture mode')
  if ((db.get<{ n: number }>('SELECT count(*) AS n FROM users')?.n ?? 0) > 0) return false
  db.tx(() => {
    const password=hashPassword('!preview-disabled!')
    db.run('INSERT INTO roles(id,name,color) VALUES (1,\'博主\',\'#66d8a6\'),(2,\'编辑\',\'#ffb14a\'),(3,\'作者\',\'#829cff\') ON CONFLICT(id) DO UPDATE SET name=excluded.name,color=excluded.color,id=CASE WHEN roles.name=\'待确认\' THEN 0 ELSE roles.id END')
    db.run('INSERT INTO users(id,account,password,nickName,email,introduce,roleId) VALUES(?,?,?,?,?,?,?)',1,'owner',password,'N0ts','owner@example.invalid','写代码，也记录生活。',1)
    db.run('INSERT INTO users(id,account,password,nickName,email,introduce,roleId) VALUES(?,?,?,?,?,?,?)',2,'writer',password,'林溪','writer@example.invalid','偶尔写一点技术笔记。',3)
    db.run(`INSERT INTO configures(name,introduce,value,isPublic) VALUES
      ('blogTitle','站点名称','N0ts Blog',1),('blogSubTitle','副标题','把思考留给时间',1),
      ('description','站点描述','记录代码、产品与生活里的灵感。',1),('keywords','站点关键词','N0ts,个人博客,技术笔记',1),
      ('createTime','建站时间','2017-12-16',1),('beian','备案信息','',1),('beianLink','备案链接','',1),
      ('favicon','图标','/favicon.ico',1),('adminName','站长昵称','N0ts',1),
      ('adminHead','站长头像','/avatars/n0ts.svg',1),('adminDescription','站长介绍','写代码，也记录生活。',1),
      ('adminLinks','社交链接','',1),('articleIntroductionNum','摘要字数','100',0),
      ('register','开放注册','0',0),('commentsDefaultApproved','已审核访客主题自动通过','1',0),
      ('commentsRequireEmail','评论需要验证邮箱','0',0),('smtp','发信配置','',0),('footerCode','页脚附加代码','',1),
      ('themeColor','主题色','#5fb4f1',1),('adminMail','站长邮箱','owner@example.invalid',0)`)
    db.run(`INSERT INTO article_classify(id,name,alias,introduce,parentId) VALUES
      (1,'前端','frontend','浏览器、交互与工程化',0),(2,'后端','backend','数据、接口与可靠系统',0),
      (3,'随笔','notes','日常与思考',0)`)
    db.run(`INSERT INTO article_tag(id,name,alias) VALUES (1,'Nuxt','nuxt'),(2,'类型安全','typescript'),(3,'SQLite','sqlite'),(4,'用户体验','ux')`)
    db.run(`INSERT INTO menu_group(id,name,mark) VALUES (1,'页首导航','header'),(2,'页脚导航','footer')`)
    db.run(`INSERT INTO menus(groupId,name,url,parentId,createdTime) VALUES
      (1,'首页','/',0,'2026-11-20T08:00:00.000Z'),(1,'工程笔记','',0,'2026-11-20T08:00:00.000Z'),
      (1,'文章归档','/archive',0,'2026-11-20T08:00:00.000Z'),(1,'Nuxt','/category/frontend',2,'2026-11-20T08:00:00.000Z'),
      (1,'数据库','/category/backend',2,'2026-11-20T08:00:00.000Z'),(2,'返回首页','/',0,'2026-11-20T08:00:00.000Z')`)
    const articles:Array<{title:string,slug:string,intro:string,content:string,className:string,tags:number[],published:string,views:number,alt:string}> = [
      { title:'把日常写成可被发现的内容', slug:'content-with-intent', intro:'一篇认真写的文章，值得在分享之前先有一张清楚的名片。从服务端渲染、结构化标题，到一份好读的摘要。', content:'<blockquote>慢一点写，清楚一点读。这里是一份本地演示内容。</blockquote><h2>一篇文章，两种读者</h2><p>打开网页的人关心它是否好读，搜索引擎先看到的是 HTML。好的内容发布流程应该同时照顾两者：标题清楚、语义明确，正文在第一次响应里就准备好。</p><h2>从正文到摘要</h2><p>简短而具体的摘要，往往比重新复述开头更适合出现在列表或搜索结果中。保存草稿时，正文和它自己的说明可以分开处理。</p><h3>一个小清单</h3><ul><li>每篇文章有独立标题和规范地址</li><li>草稿不进入公开列表和站点地图</li><li>发布前先预览，发布后再分享</li></ul><p>这篇演示之外，在 <a href="/manage">写作台</a> 里保存自己的第一篇文章吧。内容与设置都已经交接清楚。</p>', className:'frontend', tags:[1,3],alt:'书桌与日光', published:'2026-12-09T08:00:00.000Z', views:182 },
      { title:'一个程序，也有清晰的边界', slug:'one-runtime', intro:'把博客与写作台放进同一次部署，并不意味着换掉所有习惯。设计的关键，是分清页面、服务和数据各需要承担什么。', content:'<p>对于个人博客，价值最高的优化往往不是复杂的缓存层，而是减少常驻服务和不必要的请求。</p><h2>少一个进程</h2><p>页面、媒体元数据与日常接口在一个程序中完成。数据库只在需要时写盘，有些秘密只留在服务端。</p><pre><code class="language-ts">export async function prepareDraft(input: Draft) {\n  return validate(input)\n}</code></pre><p>这里用代码高亮保留示例，不把它们伪装成未经测试的性能数字。部署后可以在写作台查看实际数据。</p><h2>合适才上缓存</h2><p>短时的公开读取共享结果，文章或设置变更时清除相关缓存；浏览器不保存任何别人的数据。单个作者不需要几十个常驻容器。</p><p>在写新文章之前，请先核对记忆、照片与业务数据各自的备份策略。</p>', className:'backend', tags:[1,2,3],alt:'代码的节奏', published:'2026-12-06T08:00:00.000Z', views:136 },
      { title:'读完一本笔记，再开始写', slug:'reading-and-writing', intro:'输入不必立刻变成结果。把读过的书、走过的路和想明白的事情，慢慢写下来。', content:'<p>记录不是为了给每次阅读交作业。有时放下笔记，留一段空白，真正值得留下的句子会自己浮上来。</p><h2>用标题带回当时的场景</h2><p>一个准确的标题和几段摘要，比一长串无标题的摘录更有用。整理时给它们一个语境，也许几个星期后就能重新读懂。</p><blockquote>先写下你此刻真正理解的部分，其余可以继续读。</blockquote><p>写作台支持保存草稿，把未完成的想法留到下一次。</p>', className:'notes', tags:[4],alt:'傍晚阅读的笔记本', published:'2026-12-03T08:00:00.000Z', views:98 },
      { title:'给下一段灵感留个位置', slug:'keep-writing', intro:'轻量、可维护、想写就写。这篇本地演示文章用来检查文章列表、分类和文章详情的阅读体验。', content:'<p>重点是让未来某天想起要写的题目时，不会卡在准备工具上。</p><h2>保持记录</h2><p>写下日期、主题和一小段具体想法，过几天再回来接着写。</p><p>读完这篇示例后，试试在写作台修改它，或者在公开主页打开另一篇技术笔记。</p>', className:'notes', tags:[2,4],alt:'为灵感留出的夜空', published:'2026-11-29T08:00:00.000Z', views:63 },
    ]
    for (const [i,a] of articles.entries()) {
db.run(`INSERT INTO articles(id,title,content,images,introduction,author,views,isDraft,pageName,classifyId,createTime,updateTime,publishedAt,coverAlt) VALUES(?,?,?,?,?,?,?,0,?,?,?,?,?,?)`,
i+1,a.title,a.content,'/covers/'+['notes','code','reading','night'][i]+'.svg',a.intro,(i===3?2:1),a.views,a.slug,a.className==='frontend'?1:a.className==='backend'?2:3,a.published,a.published,a.published,a.alt)
      for(const tag of a.tags) db.run('INSERT INTO article_mid_tag(articleId,tagId) VALUES(?,?)',i+1,tag)
    }
    db.run(`INSERT INTO links(id,name,url,description,image,target,visible) VALUES
      (1,'N0ts 的 GitHub','https://github.com/n0tssss','代码、工具与偶尔的灵感，欢迎来逛逛。','/covers/links-git.svg','_blank',1),
      (2,'设计参考','https://developer.mozilla.org/zh-CN/','在动手写之前，先把细节查清楚。','/covers/links-doc.svg','_blank',1)`)
    db.run(`INSERT INTO comments(articleId,commentId,content,nickName,email,headImage,examine,createTime,ip,agent) VALUES
      (1,0,'很有启发，特别是把摘要和正文分开这一条！','小满','demo@example.invalid','/avatars/mint.svg',1,'2026-12-10T07:20:00.000Z','',''),
      (1,1,'一起慢慢写，也欢迎常回来看看。','N0ts','owner@example.invalid','/avatars/n0ts.svg',1,'2026-12-10T09:05:00.000Z','',''),
      (2,0,'本地演示的评论，可以用来测试审核和回复。','访客林','visitor@example.invalid','/avatars/peach.svg',1,'2026-12-08T09:20:00.000Z','','')`)
    db.run(`INSERT INTO featured(slot,articleId,asset,shortHeading,badge) VALUES
      ('top',1,'/covers/notes.svg','把日常写成可被发现的内容','阅读笔记'),
      ('bottom',2,'/covers/code.svg','一个程序，也有清晰的边界','工程实践')`)
  })
  return true
}
