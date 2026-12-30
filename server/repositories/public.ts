import type { DB } from '../database/connection'
import type { PublicArticle, PublicArticleContent, Tag, CommentView, Category } from '../domain/contracts'
import { listPage, likeTerm, pageArgs } from '../domain/errors'
import { publicConfigSafe, articleReaderSecret } from '../utils/auth'
import { renderArticle } from '../utils/security'
import { createDecipheriv } from 'node:crypto'

type ArticleRow = Omit<PublicArticleContent, 'articleTags' | 'images'> & { images: string; seoTitle: string; seoDescription: string; coverAlt: string }
function tagMap(db: DB, ids: number[]) {
  const tags = new Map<number, Tag[]>()
  if (ids.length === 0) return tags
  const rows = db.all<Tag & { articleId: number }>(
    `SELECT m.articleId,t.id,t.name,t.alias FROM article_mid_tag m JOIN article_tag t ON t.id=m.tagId WHERE m.articleId IN (${ids.map(() => '?').join(',')}) ORDER BY t.id`,
    ...ids)
  for (const { articleId, ...tag } of rows) tags.set(articleId, [...(tags.get(articleId) ?? []), tag])
  return tags
}
function publicRows(db: DB, rows: ArticleRow[]): PublicArticle[] {
  const tags = tagMap(db, rows.map(a => a.id))
  return rows.map((a) => ({
    id: a.id, route: `/${a.id}.html`, title: a.title, images: a.images ? a.images.split(',') : [], introduction: a.introduction,
    classifyId: a.classifyId, classifyName: a.classifyName, views: a.views, createTime: a.createTime, authorName: a.authorName,
    articleTags: tags.get(a.id) ?? [], hasPassword: false,
  }))
}

export function publicConfig(db: DB) { return publicConfigSafe(db) }
export function publicCategories(db: DB) {
  return db.all<Category & { articleCount: number }>(
    'SELECT c.id,c.name,c.alias,c.introduce,c.parentId,COUNT(a.id) AS articleCount FROM article_classify c LEFT JOIN articles a ON a.classifyId=c.id AND a.isDraft=0 GROUP BY c.id ORDER BY c.id')
}
export function publicArticles(db: DB, q: Record<string, unknown>) {
  const { index, size, offset } = pageArgs(q.pageIndex, q.pageSize, 36)
  const where: string[] = ['a.isDraft=0', "COALESCE(a.publishedAt,a.createTime)<=strftime('%Y-%m-%dT%H:%M:%fZ','now')"]
  const args: (string | number)[] = []
  if (q.classifyAlias) { where.push('c.alias=?'); args.push(String(q.classifyAlias)) }
  if (q.tagAlias) { where.push('EXISTS(SELECT 1 FROM article_mid_tag m JOIN article_tag t ON t.id=m.tagId WHERE m.articleId=a.id AND t.alias=?)'); args.push(String(q.tagAlias)) }
  const search = typeof q.title === 'string' ? q.title.trim().slice(0, 120) : ''
  if (search) {
    // Substring matching is needed for 1–2 CJK characters/partial words. FTS
    // has a separate dedicated lookup; FTS alone misses many CJK query strings.
    const term = likeTerm(search)
    where.push("(a.title LIKE ? ESCAPE '\\' OR a.introduction LIKE ? ESCAPE '\\' OR EXISTS (SELECT 1 FROM article_tag t JOIN article_mid_tag m ON m.tagId=t.id WHERE m.articleId=a.id AND t.name LIKE ? ESCAPE '\\'))")
    args.push(term, term, term)
  }
  const by = ['a.createTime DESC','a.id DESC']
  const order = q.order === 'hot' ? '(a.views * 2 + (SELECT count(*) FROM comments c WHERE c.articleId=a.id AND c.examine=1)) DESC, a.id DESC' : q.order === 'updated' ? 'a.updateTime DESC, a.id DESC' : q.order === 'oldest' ? 'a.createTime ASC, a.id ASC' : by.join(',')
  const latest = db.get<{ latest: string | null }>('SELECT max(updateTime) AS latest FROM articles WHERE isDraft=0')
  const rows = db.all<ArticleRow>(
    `SELECT a.id,a.title,a.images,a.introduction,a.classifyId,c.name AS classifyName,a.views,a.createTime,a.createTime AS updateTime,a.seoTitle,a.seoDescription,a.coverAlt,
      u.nickName AS authorName FROM articles a LEFT JOIN article_classify c ON c.id=a.classifyId LEFT JOIN users u ON u.id=a.author
      WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT ? OFFSET ?`, ...args, size, offset)
  const total = db.get<{ n: number }>(`SELECT count(*) AS n FROM articles a LEFT JOIN article_classify c ON c.id=a.classifyId WHERE ${where.join(' AND ')}`, ...args)?.n ?? 0
  return { ...listPage(publicRows(db, rows), total, index, size), latest: latest?.latest ?? null }
}
export function publicArticle(db: DB, locator: string, preview = false) {
  const numeric = /^[1-9]\d{0,9}$/.test(locator)
  const row = db.get<ArticleRow & { password:string;pageName:string|null;publishedAt:string|null } >(
    `SELECT a.id,a.pageName,a.isDraft,a.title,a.content,a.images,a.introduction,a.classifyId,c.name AS classifyName,a.views,a.createTime,a.updateTime,a.publishedAt,a.seoTitle,a.seoDescription,a.coverAlt,a.password,
      u.nickName AS authorName FROM articles a LEFT JOIN article_classify c ON c.id=a.classifyId LEFT JOIN users u ON u.id=a.author
      WHERE ${preview ? '' : 'a.isDraft=0 AND'} ${numeric ? 'a.id=?' : 'a.pageName=?'} ${preview ? '' : "AND COALESCE(a.publishedAt,a.createTime)<=strftime('%Y-%m-%dT%H:%M:%fZ','now')"} LIMIT 1`,
    numeric ? Number(locator) : locator)
  if (!row||(/^\d+$/.test(locator)&&Number(locator)>2147483647)) return undefined
  const article = publicRows(db, [row])[0]! as PublicArticle
  return {
    ...article, pageName:row.pageName,isDraft:false,publishedAt:row.publishedAt,seoTitle:row.seoTitle,seoDescription:row.seoDescription,alt:row.coverAlt,
    hasPassword: Boolean(row.password),
    // The password never leaves the read service. Each successful proof is
    // scoped to this article and derived from the reader's password; it is not
    // a permanent public grant.
    ...(row.password ? { content: '', opening: true } : { content: renderArticle(row.content) }),
  }
}
export function previewArticle(db:DB,locator:string){return publicArticle(db,locator,true)}
export function publicArticlePassword(db: DB, id: number, password: string) { return articleReaderSecret(db, id, password) }
export function publicConfigSecure(db: DB, id: number, password: string, proof: string) {
  const secret = articleReaderSecret(db, id, password)
  if (secret === undefined) return undefined
  if (secret && proof && process.env.NUXT_BACKUP_SECRET) {
    try {
      const key = articleCompartmentKey(secret, password)
      if(!key)return undefined
      const raw = Buffer.from(proof, 'base64url')
      if (raw.length < 30) return undefined
      const decipher = createDecipheriv('aes-256-gcm', key, raw.subarray(0, 12))
      decipher.setAuthTag(raw.subarray(12, 28))
      const html = Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8')
      const article = publicArticle(db, String(id))
      return article ? { ...article, content: renderArticle(html), opening: false } : undefined
    } catch { return undefined }
  }
  return publicArticle(db, String(id))
}

export function publicViews(db: DB, id: number, max = 1_000_000_000) {
  if (id <= 0 || max < 1) return false
  const changed=db.run('UPDATE articles SET views=MIN(views+1,?) WHERE id=? AND isDraft=0 AND COALESCE(publishedAt,createTime)<=?',max,id,new Date().toISOString())
  if(!changed.changes)return false
  return Number(db.get<{views:number}>('SELECT views FROM articles WHERE id=?',id)?.views??0)
}
export function publicComments(db: DB, articleId: number, q: Record<string, unknown>) {
  const { index, size, offset } = pageArgs(q.pageIndex, q.pageSize, 30)
  const columns = 'c.id,c.articleId,c.commentId,c.content,c.nickName,c.email,c.headImage,c.url,c.createTime'
  const total = db.get<{ n: number }>('SELECT count(*) AS n FROM comments c WHERE c.articleId=? AND c.commentId=0 AND c.examine=1', articleId)?.n ?? 0
  const rows = db.all<CommentView>(
    `SELECT ${columns} FROM comments c WHERE c.articleId=? AND c.commentId=0 AND c.examine=1 ORDER BY c.top DESC,c.id DESC LIMIT ? OFFSET ?`, articleId, size, offset)
  const parents = new Map(rows.map(x => [x.id, { ...x, children: [] as CommentView[] }]))
  // Only approved descendants of the current page are loaded. Avoid export
  // of pending replies and avoid an N+1 recursion per parent.
  if (parents.size) {
    const descendants = db.all<CommentView & {parentId:number,parentName:string}>(
      `WITH RECURSIVE tree(id) AS (SELECT id FROM comments WHERE articleId=? AND commentId=0 AND examine=1
       UNION ALL SELECT c.id FROM comments c JOIN tree ON c.commentId=tree.id WHERE c.articleId=? AND c.examine=1)
       SELECT ${columns},p.id AS parentId,p.nickName AS parentName FROM comments c JOIN tree t ON t.id=c.id JOIN comments p ON p.id=c.commentId
       ORDER BY c.commentId,c.id LIMIT ?`, articleId, articleId, size * 30 + 1)
    for (const child of descendants) {
      let owner:CommentView|undefined = parents.get(child.parentId)
      // Reply SQL carries a direct parent. Attach the flattened descendants
      // to their visible root without unbounded recursion.
      if (!owner) continue // A reply is visible only with an approved ancestor on this page.
      while (child.commentId !== owner.id) {
        const ownerChain:CommentView=owner;const next:CommentView|undefined = ownerChain.children?.find(c=>c.id===child.commentId)
        if (!next) break
        owner = next
      }
      const { parentId: _, ...reply } = child
      if(owner)owner.children?.push(reply)
    }
  }
  return {rows:[...parents.values()],totalSize:total,totalPage:Math.ceil(total/size),pageIndex:index,pageSize:size}
}
export function publicArticleLinks(db: DB) {
  return db.all<{ id: number; title: string; lastmod: string | null }>(
    `SELECT id,title,publishedAt AS lastmod FROM articles WHERE isDraft=0 AND COALESCE(publishedAt,createTime)<=strftime('%Y-%m-%dT%H:%M:%fZ','now') ORDER BY id`)
}
