import type { DB } from '../database/connection'
import type { Viewer, ArticleDetail, ArticleListItem, Tag, Category, CommentView, Page, Role } from '../domain/contracts'
import { fail, integer, likeTerm, listPage, pageArgs, safeInteger } from '../domain/errors'
import { articleImages, plainText, safeUrl, summarize, readingSecret } from '../utils/security'
import { invalidatePublic } from '../utils/db'
import { z } from 'zod'
import type { H3Event } from 'h3'

export function audit(db: DB, event: H3Event, action: string, details: Record<string, unknown>) {
  // Deliberately keep whitelisted metadata, never form bodies, mail codes,
  // passwords, cookies or authorization headers.
  const kind = action.split('.')[0] || 'system'
  db.run(`INSERT INTO logs(method,className,fucntionName,uri,body,query,userId) VALUES(?,?,?,?,?,?,?)`,
    event.method, kind, action, event.path.slice(0, 240), JSON.stringify(details).slice(0, 8192), '', optionalViewer(event, db)?.id ?? null)
  db.run('DELETE FROM logs WHERE id <?', db.get<{ maxId: number }>('SELECT COALESCE(max(id),0) AS maxId FROM logs')!.maxId - 8999)
}
export function profile(db: DB, user: Viewer) {
  return db.get('SELECT id,account,nickName,email,headImage,url,introduce,roleId AS role,registerTime FROM users WHERE id=?', user.id)
}
export function dashboardStats(db: DB, user: Viewer) {
  const where = user.role === 3 ? ' WHERE a.author=?' : ''
  const args = user.role === 3 ? [user.id] : []
  return db.get(`SELECT
    count(*) AS total,
    COALESCE(sum(CASE WHEN a.isDraft=0 THEN 1 ELSE 0 END),0) AS published,
    COALESCE(sum(CASE WHEN a.isDraft=1 THEN 1 ELSE 0 END),0) AS drafts,
    COALESCE(sum(a.views),0) AS views,
    (SELECT count(*) FROM comments c ${user.role === 3 ? 'JOIN articles a ON c.articleId=a.id WHERE c.examine=0 AND a.author=?' : 'WHERE c.examine=0'}) AS pending
    FROM articles a${where}`, ...args, ...args) ?? { total:0,published:0,drafts:0,views:0,pending:0 }
}

interface AuthorArticle extends ArticleListItem { content: string; pageName: string; isDraft: boolean; publishedAt: string | null; seoTitle: string; seoDescription: string; coverAlt: string; author: number }
export function managedArticles(db: DB, viewer: Viewer, q: Record<string, unknown>) {
  const { index, size, offset } = pageArgs(q.pageIndex, q.pageSize, 50)
  const where: string[] = []
  const args: (string | number)[] = []
  if (viewer.role === 3) { where.push('a.author=?'); args.push(viewer.id) }
  if (typeof q.classifyAlias === 'string' && q.classifyAlias) { where.push('c.alias=?'); args.push(q.classifyAlias) }
  if (q.isDraft === 'true' || q.isDraft === 'false') { where.push('a.isDraft=?'); args.push(q.isDraft === 'true' ? 1 : 0) }
  if (typeof q.title === 'string' && q.title.trim()) { where.push("a.title LIKE ? ESCAPE '\\'"); args.push(likeTerm(q.title.trim())) }
  const cond = (where.length ? 'WHERE ' : '') + where.join(' AND ')
  const total = db.get<{ n: number }>(`SELECT count(*) AS n FROM articles a LEFT JOIN article_classify c ON c.id=a.classifyId ${cond}`, ...args)?.n ?? 0
  const rows = db.all<AuthorArticle>(
    `SELECT a.id,a.title,a.images,a.introduction,a.classifyId,c.name AS classifyName,a.views,a.createTime,a.updateTime,u.nickName AS authorName,a.password,a.content,a.pageName,a.isDraft,a.publishedAt,a.seoTitle,a.seoDescription,a.coverAlt,a.author
     FROM articles a LEFT JOIN article_classify c ON c.id=a.classifyId LEFT JOIN users u ON u.id=a.author ${cond} ORDER BY a.updateTime DESC,a.id DESC LIMIT ? OFFSET ?`, ...args, size, offset)
  const ids = rows.map(r => r.id)
  const tags = new Map<number, Tag[]>()
  if (ids.length) {
    for (const { articleId, ...tag } of db.all<Tag & { articleId: number }>(`SELECT m.articleId,t.id,t.name,t.alias FROM article_mid_tag m JOIN article_tag t ON t.id=m.tagId WHERE m.articleId IN (${ids.map(() => '?').join(',')}) ORDER BY t.id`, ...ids))
      tags.set(articleId, [...(tags.get(articleId) ?? []), tag])
  }
  return listPage(rows.map((a) => ({
    id: a.id, title: a.title, images: Array.isArray(a.images) ? a.images : String(a.images??'').split(',').filter(Boolean), introduction: a.introduction, classifyId: a.classifyId, classifyName: a.classifyName,
    views: a.views, createTime: a.createTime, updateTime: a.updateTime, author: a.author, authorName: a.authorName, articleTags: tags.get(a.id) ?? [],
    password: Boolean(a.password), pageName: a.pageName ?? '', isDraft: Boolean(a.isDraft), publishedAt: a.publishedAt && a.publishedAt <= new Date().toISOString() && !a.isDraft ? a.publishedAt : null,
    seoTitle: a.seoTitle, seoDescription: a.seoDescription, coverAlt: a.coverAlt, content: a.content,
  })), total, index, size)
}
export function findAuthorArticle(db: DB, viewer: Viewer, rawId: unknown) {
  const id = integer(rawId, '文章编号')
  const a = db.get<Omit<AuthorArticle,'images'> & {images:string|string[]}>('SELECT a.*,u.nickName AS authorName,c.name AS classifyName FROM articles a LEFT JOIN users u ON u.id=a.author LEFT JOIN article_classify c ON c.id=a.classifyId WHERE a.id=?', id)
  if (!a) fail(404, '文章不存在或已删除', 'NOT_FOUND')
  if (viewer.role === 3 && viewer.id !== a.author) fail(403, '只能处理自己的文章', 'FORBIDDEN')
  // The database stores image paths as a comma-separated column, while the
  // editing UI consumes the same array shape as the list/public DTOs.
  return {...a,pageName:a.pageName??'',images:Array.isArray(a.images)?a.images:String(a.images??'').split(',').filter(Boolean)}
}
/** Complete editor DTO shared by load, update and revision restore responses. */
export function editorArticle(db: DB, viewer: Viewer, rawId: unknown) {
  const article=findAuthorArticle(db,viewer,rawId)
  return {...article,isDraft:Boolean(article.isDraft),password:Boolean(article.password),articleTags:tagsOf(db,[article.id]).get(article.id)??[]}
}

export const articleInput = z.object({
  title: z.string().trim().min(1, '请填写文章标题').max(180, '标题最多 180 字'),
  content: z.string().max(2_000_000, '正文过长').refine(v => !/<(?:script|iframe|form|link|meta|object)\b/i.test(v), '正文不能包含脚本、表单或嵌入标签'),
  introduction: z.string().trim().max(1200, '摘要过长').optional(),
  cover: z.string().trim().max(50_000).refine(v => !v || /^(https?:\/\/|\/(?!\/)|data:image\/(?:png|jpeg|webp|gif);base64,)/i.test(v), '封面必须是 http(s)、站内或图片数据').optional(),
  coverAlt: z.string().trim().max(180).optional(),
  pageName: z.union([z.literal(''), z.string().trim().max(100).regex(/^[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*$/, '地址别名只能使用英文字母、数字或连字符')]).optional(),
  classifyId: z.coerce.number().int().positive('请选择分类'),
  tagIds: z.array(z.number().int().positive()).max(20).optional(),
  isDraft: z.boolean(),
  publish: z.boolean().optional(),
  password: z.string().max(100, '文章访问密码最多 100 字符').optional(),
  clearPassword: z.boolean().optional(),
  seoTitle: z.string().trim().max(120).optional(),
  seoDescription: z.string().trim().max(700).optional(),
})
export type ArticleInput = z.infer<typeof articleInput>
export function saveArticle(db: DB, viewer: Viewer, raw: unknown, rawId?: unknown) {
  const safe = articleInput.safeParse(raw)
  if (!safe.success) {
    const fields:Record<string,string>={}
    for(const issue of safe.error.issues){const key=String(issue.path[0]??'');if(key&&!fields[key])fields[key]=issue.message}
    return fail(400,safe.error.issues[0]?.message||'请检查文章内容','VALIDATION',fields)
  }
  const v:ArticleInput=safe.data
  let id: number | undefined = rawId === undefined ? undefined : integer(rawId, '文章编号')
  const tags = [...new Set(v.tagIds ?? [])]
  if (!v.isDraft && !v.publish) fail(409, '请选择保存草稿或发布', 'PUBLISH_CONFIRM')
  if (v.publish && !v.isDraft && !v.title.trim()) fail(400, '发布前请填写标题')
  return db.tx(() => {
    const previous = id === undefined ? undefined : findAuthorArticle(db, viewer, id)
    if (previous && previous.isDraft && v.publish && !v.isDraft && !v.title.trim()) fail(400, '发布前请填写标题')
    if (!db.get('SELECT id FROM article_classify WHERE id=?', v.classifyId)) fail(400, '所选分类不存在')
    if (tags.length) {
      const count = db.get<{ n: number }>(`SELECT count(*) AS n FROM article_tag WHERE id IN (${tags.map(() => '?').join(',')})`, ...tags)!.n
      if (count !== tags.length) fail(400, '部分标签不存在')
    }
    if (v.pageName && db.get('SELECT id FROM articles WHERE pageName=? AND id IS NOT ?', v.pageName, id ?? null)) fail(409, '地址别名已被使用')
    if (db.get('SELECT id FROM articles WHERE title=? AND id IS NOT ?', v.title, id ?? null)) fail(409, '已有同名文章，请换一个标题')
    const cover = v.cover ?? ''
    const body = v.content.replace(/\u0000/g, '')
    const summary = v.introduction || summarize(plainText(body), 100)
    const now = new Date().toISOString()
    const password:string=String(v.clearPassword ? '' : v.password ? readingSecret(v.password) : previous?.password ?? '')
    if (id !== undefined && previous) {
      if (previous.title !== v.title || previous.content !== body || (previous.pageName || String(id)) !== (v.pageName || String(id)) || previous.introduction !== summary) {
        db.run('INSERT INTO article_revisions(articleId,authorId,title,content,introduction,pageName) VALUES(?,?,?,?,?,?)',id,previous.author,previous.title,previous.content,previous.introduction,previous.pageName)
        db.run('DELETE FROM article_revisions WHERE articleId=? AND id NOT IN (SELECT id FROM article_revisions WHERE articleId=? ORDER BY id DESC LIMIT 20)',id,id)
      }
      db.run(`UPDATE articles SET title=?,content=?,images=?,introduction=?,pageName=?,password=?,classifyId=?,updateTime=?,isDraft=?,
        publishedAt=?,publishRequested=?,seoTitle=?,seoDescription=?,coverAlt=? WHERE id=? AND author=?`,
        v.title, body, articleImages(body, cover).join(','), summary, v.pageName || null, password, v.classifyId, now, v.isDraft ? 1 : 0,
        previous.isDraft && v.publish ? now : previous.publishedAt, v.publish ? 1 : 0, v.seoTitle ?? '', v.seoDescription ?? '', v.coverAlt ?? '', id, previous.author)
      db.run('DELETE FROM article_mid_tag WHERE articleId=?', id)
    } else {
      // Overflow of legacy integer AUTO_INCREMENT is a hard migration error.
      if ((db.get<{ id: number | null }>('SELECT max(id) AS id FROM articles')?.id ?? 0) >= 2147483647) fail(507, '文章编号空间已用尽')
      const result = db.run(`INSERT INTO articles(title,content,images,introduction,author,isDraft,pageName,password,classifyId,createTime,updateTime,publishedAt,publishRequested,seoTitle,seoDescription,coverAlt)
        VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, v.title, body, articleImages(body, cover).join(','), summary, viewer.id, v.isDraft ? 1 : 0,
        v.pageName || null, password, v.classifyId, now, now, v.publish ? now : null, v.publish ? 1 : 0, v.seoTitle ?? '', v.seoDescription ?? '', v.coverAlt ?? '')
      id = result.lastId
    }
    for (const tag of tags) db.run('INSERT INTO article_mid_tag(articleId,tagId) VALUES(?,?)', id, tag)
    return id
  })
}
export function removeArticles(db: DB, viewer: Viewer, raw: unknown) {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > 100) fail(400, '请选择 1–100 篇文章')
  const ids = [...new Set(raw.map(id => integer(id, '文章编号')))]
  for (const id of ids) findAuthorArticle(db, viewer, id)
  db.tx(() => { for(const id of ids) db.run('DELETE FROM articles WHERE id=?', id) })
  return ids.length
}
export function revisions(db: DB, viewer: Viewer, rawId: unknown) {
  const a = findAuthorArticle(db, viewer, rawId)
  return db.all('SELECT id,title,introduction,pageName,createdTime FROM article_revisions WHERE articleId=? ORDER BY id DESC',a.id)
}
export function restoreRevision(db: DB, viewer: Viewer, id: unknown, revision: unknown) {
  const a = findAuthorArticle(db, viewer, id)
  const r = db.get<{ title: string; content: string; introduction: string; pageName: string }>('SELECT title,content,introduction,pageName FROM article_revisions WHERE id=? AND articleId=?', integer(revision, '版本编号'), a.id)
  if (!r) fail(404, '历史版本不存在')
  saveArticle(db, viewer, { title:r.title, content:r.content, pageName:(r.pageName ?? '') === String(a.id) ? '' : (r.pageName ?? ''), introduction:r.introduction, classifyId:a.classifyId,
    isDraft:Boolean(a.isDraft), publish:true, password:'', clearPassword:false, tagIds:tagsOf(db,[a.id]).get(a.id)?.map((t:Tag)=>t.id) }, a.id)
  return findAuthorArticle(db, viewer, a.id!)
}

export function listCategories(db: DB) {
  return db.all<Category & { count: number }>('SELECT c.id,c.name,c.alias,c.introduce,c.parentId,count(a.id) AS count FROM article_classify c LEFT JOIN articles a ON a.classifyId=c.id GROUP BY c.id ORDER BY c.id')
}
export function listTags(db: DB) {
  return db.all<Tag & { count: number }>('SELECT t.id,t.name,t.alias,count(m.articleId) AS count FROM article_tag t LEFT JOIN article_mid_tag m ON m.tagId=t.id GROUP BY t.id ORDER BY t.id')
}
export function tagsOf(db: DB, ids: number[]) {
  const map = new Map<number, Tag[]>()
  if(ids.length) for(const {articleId,...tag} of db.all<Tag & { articleId: number }>(`SELECT m.articleId,t.id,t.name,t.alias FROM article_mid_tag m JOIN article_tag t ON t.id=m.tagId WHERE m.articleId IN (${ids.map(()=>'?').join(',')}) ORDER BY t.id`,...ids))
    map.set(articleId,[...(map.get(articleId) ?? []),tag])
  return map
}

export const taxonomyInput = z.object({ name:z.string().trim().min(1).max(80), alias:z.string().trim().min(1).max(100).regex(/^[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*$/), introduce:z.string().max(600).optional(), parentId:z.number().int().min(0).optional() })
export type TaxonomyInput = z.infer<typeof taxonomyInput>
export function saveTaxonomy(db: DB, kind: 'classify' | 'tag', raw: unknown, id?: unknown) {
  const v = raw as TaxonomyInput
  if(kind==='tag') {
    if (id === undefined) {
      if(db.get('SELECT id FROM article_tag WHERE name=? OR alias=?',v.name,v.alias)) fail(409,'标签名称或别名已存在')
      return db.run('INSERT INTO article_tag(name,alias) VALUES(?,?)',v.name,v.alias).lastId
    }
    const n = integer(id,'标签编号')
    if(!db.get('SELECT id FROM article_tag WHERE id=?',n)) fail(404,'标签不存在')
    if(db.get('SELECT id FROM article_tag WHERE (name=? OR alias=?) AND id<>?',v.name,v.alias,n)) fail(409,'标签名称或别名已存在')
    db.run('UPDATE article_tag SET name=?,alias=? WHERE id=?',v.name,v.alias,n)
    return n
  }
  const n = id === undefined ? undefined : integer(id,'分类编号')
  const parentId = v.parentId ?? 0
  if (parentId && parentId === n) fail(400,'不能把分类自身设为父分类')
  if(parentId && !db.get('SELECT id FROM article_classify WHERE id=?',parentId)) fail(400,'父分类不存在')
  const check = db.get<{id:number,parentId:number}>('SELECT id,parentId FROM article_classify WHERE (name=? OR alias=?) AND id IS NOT ?',v.name,v.alias,n ?? null)
  if(check) fail(409,'分类名称或别名已存在')
  // An edit must never close a cycle in an existing category hierarchy.
  const seen = new Set<number>()
  let ancestor = parentId
  while(ancestor && !seen.has(ancestor)) {
    if(ancestor===n) fail(400,'不能把分类移到自己或自己的子分类下')
    seen.add(ancestor)
    ancestor = db.get<{parentId:number}>('SELECT parentId FROM article_classify WHERE id=?',ancestor)?.parentId ?? 0
  }
  const introduce = v.introduce ?? ''
  if(n!==undefined) { db.run('UPDATE article_classify SET name=?,alias=?,introduce=?,parentId=? WHERE id=?',v.name,v.alias,introduce,parentId,n); return n }
  return db.run('INSERT INTO article_classify(name,alias,introduce,parentId) VALUES(?,?,?,?)',v.name,v.alias,introduce,parentId).lastId
}
export function deleteTaxonomy(db: DB, kind:'classify'|'tag', rawId:unknown) {
  const id = integer(rawId,'编号')
  if(kind==='tag') {
    if(!db.get('SELECT id FROM article_tag WHERE id=?',id)) fail(404,'标签不存在')
    db.tx(()=>{db.run('DELETE FROM article_mid_tag WHERE tagId=?',id);db.run('DELETE FROM article_tag WHERE id=?',id)})
  } else {
    if(!db.get('SELECT id FROM article_classify WHERE id=?',id)) fail(404,'分类不存在')
    if(db.get('SELECT id FROM articles WHERE classifyId=? LIMIT 1',id)) fail(409,'请先将此分类下的文章移到其他分类')
    if(db.get('SELECT id FROM article_classify WHERE parentId=? LIMIT 1',id)) fail(409,'请先处理此分类的子分类')
    db.run('DELETE FROM article_classify WHERE id=?',id)
  }
}

export type ManagedComment = CommentView & { articleTitle: string; userId: number | null; ip: string; agent: string; examine: boolean; top: boolean; hasDescendants: boolean }
export function managedComments(db: DB, viewer: Viewer, q: Record<string, unknown>) {
  const { index,size,offset } = pageArgs(q.pageIndex,q.pageSize,50)
  const where: string[]=[]; const args:(string|number)[]=[]
  if(viewer.role===3) { where.push('a.author=?');args.push(viewer.id) }
  if(['approved','pending','spam'].includes(String(q.status))) {
    where.push('c.examine=?');args.push(q.status==='approved'?1:0)
    if(q.status==='spam') { where.push("c.agent='' AND c.ip=''");args.push() }
  }
  if(q.articleId!==undefined && q.articleId!=='') { where.push('c.articleId=?');args.push(integer(q.articleId,'文章编号')) }
  if(typeof q.q==='string' && q.q.trim()) { where.push("(c.content LIKE ? ESCAPE '\\' OR c.nickName LIKE ? ESCAPE '\\')");args.push(likeTerm(q.q.trim().slice(0,80)),likeTerm(q.q.trim().slice(0,80))) }
  const cond=where.length?'WHERE '+where.join(' AND '):''
  const total=db.get<{n:number}>(`SELECT count(*) AS n FROM comments c LEFT JOIN articles a ON a.id=c.articleId ${cond}`,...args)!.n
  const rows=db.all<ManagedComment>(`SELECT c.id,c.articleId,c.commentId,c.content,c.nickName,c.email,c.headImage,c.url,c.createTime,c.userId,c.ip,c.agent,c.examine,c.top,
    a.title AS articleTitle, EXISTS(SELECT 1 FROM comments d WHERE d.commentId=c.id) AS hasDescendants
    FROM comments c LEFT JOIN articles a ON a.id=c.articleId ${cond} ORDER BY c.examine,c.id DESC LIMIT ? OFFSET ?`,...args,size,offset)
  return listPage(rows.map(c=>({...c,examine:Boolean(c.examine),top:Boolean(c.top),hasDescendants:Boolean(c.hasDescendants)})),total,index,size)
}
export function setCommentModeration(db: DB, viewer: Viewer, rawId:unknown, raw:unknown) {
  const id = integer(rawId,'评论编号')
  const patch=raw as {examine?:boolean,top?:boolean}
  if(typeof patch.examine!=='boolean' && typeof patch.top!=='boolean') fail(400,'没有可更新的审核状态')
  if(viewer.role===3 && (typeof patch.top==='boolean' && !db.get('SELECT c.id FROM comments c JOIN articles a ON c.articleId=a.id WHERE c.id=? AND a.author=?',id,viewer.id) || typeof patch.examine==='boolean'))
    fail(403,'作者只能置顶自己的文章评论','FORBIDDEN')
  db.tx(()=>{
    const comment=db.get<{articleId:number,commentId:number}>(`SELECT articleId,commentId FROM comments WHERE id=?`,id)
    if(!comment) fail(404,'评论不存在')
    if(typeof patch.examine==='boolean') {
      if(patch.examine && comment.commentId && !db.get('SELECT id FROM comments WHERE id=? AND examine=1',comment.commentId)) fail(409,'请先通过父评论，再通过回复')
      db.run('UPDATE comments SET examine=? WHERE id=?',patch.examine?1:0,id)
    }
    if(typeof patch.top==='boolean') db.run('UPDATE comments SET top=? WHERE id=?',patch.top?1:0,id)
  })
}
export function deleteComment(db: DB, viewer: Viewer, rawId:unknown) {
  const id = integer(rawId,'评论编号')
  db.tx(()=>{
    const c=db.get<{userId:number|null,author:number}>(`SELECT c.userId,a.author FROM comments c JOIN articles a ON c.articleId=a.id WHERE c.id=?`,id)
    if(!c) fail(404,'评论不存在')
    if(viewer.role===3 && c.author!==viewer.id) fail(403,'不能删除其他文章下的评论','FORBIDDEN')
    if(viewer.role===2 && c.author!==viewer.id) fail(403,'管理员只能处理自己文章下的评论','FORBIDDEN')
    db.run(`WITH RECURSIVE tree(id) AS (SELECT id FROM comments WHERE id=? UNION ALL SELECT c.id FROM comments c JOIN tree ON c.commentId=tree.id)
      DELETE FROM comments WHERE id IN (SELECT id FROM tree)`,id)
  })
}

export const linkInput=z.object({name:z.string().trim().min(1).max(100),url:z.string().trim().max(400).refine(u=>/^https?:\/\//i.test(u),'请输入 http(s) 地址'),description:z.string().max(400).optional(),image:z.string().max(50_000).refine(u=>!u||/^(https?:\/\/|\/(?!\/)|data:image\/(?:png|jpeg|webp|gif);base64,)/i.test(u),'头像地址无效').optional(),target:z.enum(['_blank','_self']).optional(),visible:z.boolean().optional()})
function linkImage(image:string) { return !image?'':image.startsWith('i=')?decodeURIComponent(image.slice(2)):image }
export function publicLinks(db: DB) { return db.all<{id:number,name:string,url:string,description:string,image:string,target:string,createTime:string}>('SELECT id,name,url,description,image,target,createTime FROM links WHERE visible=1 ORDER BY id').map(({image,...link})=>({...link,image:linkImage(image)})) }
export function saveLink(db:DB,raw:unknown,rawId?:unknown) {
  const v=raw as z.infer<typeof linkInput>
  const p=v.image?`i=${encodeURIComponent(v.image)}`:''; safeUrl(v.url)
  const id=rawId===undefined?undefined:integer(rawId,'友链编号')
  if(id!==undefined) {
    if(!db.get('SELECT id FROM links WHERE id=?',id)) fail(404,'友链不存在')
    db.run('UPDATE links SET name=?,url=?,description=?,image=?,target=?,visible=? WHERE id=?',v.name,v.url,v.description??'',p,v.target??'_blank',v.visible===false?0:1,id)
    return id
  }
  return db.run('INSERT INTO links(name,url,description,image,target,visible) VALUES(?,?,?,?,?,?)',v.name,v.url,v.description??'',p,v.target??'_blank',v.visible===false?0:1).lastId
}
export function managedLinks(db:DB) {
  return db.all<{id:number,name:string,url:string,description:string,image:string,target:string,visible:boolean,createTime:string}>('SELECT id,name,url,description,image,target,visible,createTime FROM links ORDER BY id').map(l=>({...l,image:linkImage(l.image),visible:Boolean(l.visible)}))
}

export function menuTree<T extends {id:number,parentId:number,children:T[]}>(rows: Omit<T,'children'>[], parentId=0, seen=new Set<number>()):T[] {
  return rows.filter(m=>m.parentId===parentId && !seen.has(m.id)).map(m=>{if(m.parentId===m.id)return {...m,children:[] as T[]} as T;seen.add(m.id);return {...m,children:menuTree(rows,m.id,seen)} as T})
}
export function publicMenus(db:DB,mark:string) {
  const group=db.get<{id:number}>('SELECT id FROM menu_group WHERE mark=?',mark)
  if(!group) return []
  return menuTree(db.all<{id:number,parentId:number,groupId:number,name:string,url:string,createdTime:string}>('SELECT id,parentId,groupId,name,url,createdTime FROM menus WHERE groupId=? ORDER BY id',group.id).map(m=>({...m,url:/^(?:\/|https?:\/\/)/i.test(m.url)?m.url:''})))
}
export function allMenus(db:DB) {
  const groups=db.all<{id:number,name:string,mark:string,createdTime:string}>('SELECT id,name,mark,createdTime FROM menu_group ORDER BY id')
  const flat=db.all<{id:number,parentId:number,groupId:number,name:string,url:string,createdTime:string}>('SELECT id,parentId,groupId,name,url,createdTime FROM menus ORDER BY id')
  const assigned=new Set<number>()
  const markTree=(nodes:any[])=>{for(const node of nodes){assigned.add(node.id);markTree(node.children)}} 
  const result:any[]=groups.map(g=>{ const nodes:any[]=menuTree(flat.filter(m=>m.groupId===g.id));markTree(nodes);return {...g,menu:nodes} })
  const orphan=flat.filter(m=>!assigned.has(m.id))
  if(orphan.length)result.push({id:0,name:'等待归类',mark:'unassigned',createdTime:'',menu:menuTree(orphan)})
  return result
}
const groupInput=z.object({name:z.string().trim().min(1).max(80, '菜单组名称过长'),mark:z.string().trim().min(1).max(80).regex(/^[a-z0-9-]+$/,'标识只允许小写字母、数字和连字符'),id:z.number().int().positive().optional()}).strict()
const menuInput=z.object({name:z.string().trim().min(1).max(80),url:z.string().trim().max(1000).refine(u=>/^(\/(?!\/(?:\/|\\|[a-zA-Z][\w-]*:))|https?:\/\/)/.test(u),'请输入站内路径或 http(s) 外链'),parentId:z.number().int().min(0),groupId:z.number().int().min(1),id:z.number().int().positive().optional()}).strict()
export function saveMenu(db:DB,kind:'group'|'menu',raw:unknown) {
  if(kind==='group') {
    const v=raw as {name:string,mark:string,id?:number}; if(v.id!==undefined&&!db.get('SELECT id FROM menu_group WHERE id=?',v.id)) fail(404,'菜单组不存在')
    if(db.get('SELECT id FROM menu_group WHERE mark=? AND id IS NOT ?',v.mark,v.id??null)) fail(409,'菜单组标识已存在')
    if(v.id!==undefined) { db.run('UPDATE menu_group SET name=?,mark=? WHERE id=?',v.name,v.mark,v.id);return {id:v.id} }
    return {id:db.run('INSERT INTO menu_group(name,mark) VALUES(?,?)',v.name,v.mark).lastId}
  }
  const v=raw as {name:string,url:string,parentId:number,groupId:number,id?:number}
  if(db.get('SELECT id FROM menus WHERE name=? AND id IS NOT ?',v.name,v.id??null)) fail(409,'菜单名称已存在')
  if(!db.get('SELECT id FROM menu_group WHERE id=?',v.groupId)) fail(400,'菜单组不存在')
  if(v.parentId && !db.get('SELECT id FROM menus WHERE id=?',v.parentId)) fail(400,'父菜单不存在')
  if(v.id!==undefined) {
    const previous=db.get<{parentId:number}>(`SELECT parentId FROM menus WHERE id=?`,v.id);if(!previous) fail(404,'菜单不存在')
    if(v.id===v.parentId) fail(400,'不能把菜单设为自己的父项')
    for(let p:number=v.parentId,visti=0;p!==0;) {
      const parent=db.get<{id:number,parentId:number}>(`SELECT id,parentId FROM menus WHERE id=?`,p) as {id:number,parentId:number}|undefined
      if(!p) break
      if(!parent) fail(400,'父菜单不存在')
      if(parent.id===v.id) fail(400,'不能形成循环菜单')
      p=parent.parentId;if(++visti>100) fail(400,'菜单嵌套层级过深')
    }
    db.run('UPDATE menus SET name=?,url=?,parentId=?,groupId=? WHERE id=?',v.name,v.url,v.parentId,v.groupId,v.id)
    return {id:v.id}
  }
  return {id:db.run('INSERT INTO menus(name,url,parentId,groupId) VALUES(?,?,?,?)',v.name,v.url,v.parentId,v.groupId).lastId}
}
export function deleteGroup(db:DB,id:number) {
  if(!db.get('SELECT id FROM menu_group WHERE id=?',id)) fail(404,'菜单组不存在')
  db.tx(()=>{db.run('DELETE FROM menus WHERE groupId=?',id);db.run('DELETE FROM menu_group WHERE id=?',id)})
}
export function deleteMenu(db:DB,id:number) {
  if(!db.get('SELECT id FROM menus WHERE id=?',id)) fail(404,'菜单不存在')
  db.tx(()=>{
    const seen=new Set<number>()
    // Recursive DELETE has to read the original tree, not earlier deletions
    // from archive tiers, so choose descendants first and delete bottom-up.
    const children=db.all<{id:number,parentId:number}>('SELECT id,parentId FROM menus ORDER BY id')
    const subtree=new Set<number>([id]);let added=true
    while(added) {added=false;for(const c of children)if(!subtree.has(c.id)&&subtree.has(c.parentId)){subtree.add(c.id);added=true}}
    if(subtree.size>5000) fail(400,'菜单数据过多，请整理后再试')
    for(const n of subtree){if(seen.has(n))continue;db.run('DELETE FROM menus WHERE id=?',n);seen.add(n)}
  })
}

export function updateFeatured(db:DB,raw:unknown) {
  const patch=raw as {lampOn?:boolean, slot?:string, articleId?:number|null, shortHeading?:string, badge?:string, asset?:string, enabled?:boolean}
  db.tx(()=>{
    if(patch.lampOn!==undefined) {
      const row=db.get<{value:string}>('SELECT value FROM configures WHERE name=?','lampOn')
      if(row) db.run('UPDATE configures SET value=? WHERE name=?',patch.lampOn?'1':'0','lampOn')
      else db.run("INSERT INTO configures(name,introduce,value,isPublic) VALUES('lampOn','首页灯效','','1')",)
    }
    if(patch.slot && ['top','bottom'].includes(patch.slot) && patch.articleId !== null && patch.articleId !== undefined) {
      const articleId=Number(patch.articleId)
      if(!Number.isSafeInteger(articleId)||articleId<=0||!db.get('SELECT id FROM articles WHERE id=?',articleId)) fail(404,'文章不存在')
      if(patch.shortHeading!==undefined&&String(patch.shortHeading).length>120) fail(400,'推荐标题最多 120 字')
      if(patch.badge!==undefined&&String(patch.badge).length>20) fail(400,'徽标最多 20 字')
      const asset=String(patch.asset??'/covers/notes.svg')
      if(!/^(?:\/covers\/[\w.-]+|https?:\/\/)/.test(asset)) fail(400,'推荐封面地址无效')
      db.run('INSERT INTO featured(slot,articleId,asset,shortHeading,badge,enabled) VALUES(?,?,?,?,?,1) ON CONFLICT(slot) DO UPDATE SET articleId=excluded.articleId,asset=?,shortHeading=?,badge=?,enabled=?',
        patch.slot, articleId, asset, patch.shortHeading??'', patch.badge??'', asset, patch.shortHeading??'', patch.badge??'',patch.enabled===false?0:1)
    }
  });invalidatePublic()
}
