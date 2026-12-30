export type Role = 1 | 2 | 3
export interface Viewer { id: number; role: Role; account: string; nickName: string; email: string; passwordVersion: number }
export interface Tag { id: number; name: string; alias: string }
export interface Category { id: number; name: string; alias: string; introduce: string; parentId: number }
export interface ArticleListItem {
  id: number; title: string; images: string[]; introduction: string; classifyId: number; classifyName: string;
  views: number; createTime: string; updateTime: string; authorName: string; articleTags: Tag[]; password: boolean;
}
export interface ArticleDetail extends ArticleListItem { content: string; passwordHash: string; pageName: string; isDraft: boolean; publishedAt: string | null }
export interface PublicArticle { id: number; route: string; title: string; images: string[]; introduction: string; classifyId: number; classifyName: string; views: number; createTime: string; authorName: string; articleTags: Tag[]; hasPassword: boolean }
export interface PublicArticleContent extends Omit<PublicArticle, 'hasPassword'> { content: string }
export interface CommentView { id: number; articleId: number; commentId: number; content: string; nickName: string; email: string; headImage: string; url: string; createTime: string; parentName?: string; children?: CommentView[] }
export interface Page<T> { pageIndex: number; pageSize: number; totalSize: number; totalPage: number; rows: T[] }
export type Settings = Record<string, string>
