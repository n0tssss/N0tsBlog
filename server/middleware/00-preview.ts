// Fixtures are enabled explicitly for local previews and end-to-end runs only.
export default defineEventHandler(event=>{
  if(process.env.NITRO_PRESET !== 'preview-fixture')return
  if(['/','/manage','/archive','/friend','/auth/verify','/auth/recover','/reader/verify','/comments/verify','/api/profile'].includes(event.path)||event.path.startsWith('/api/public/') || event.path.startsWith('/api/manage/') || event.path.startsWith('/api/auth/') || event.path.startsWith('/api/reader/') || event.path.startsWith('/manage/') || event.path.startsWith('/_nuxt/') || event.path.endsWith('.html') || event.path.startsWith('/category/') || event.path.startsWith('/tag/') || event.path.startsWith('/search') || event.path.startsWith('/covers/') || event.path.startsWith('/avatars/') || ['/favicon.ico','/sitemap.xml','/robots.txt'].includes(event.path))return
  if((event.method==='GET' || event.method==='HEAD'))return
  throw createError({statusCode:404,statusMessage:'Page Not Found'})
})
