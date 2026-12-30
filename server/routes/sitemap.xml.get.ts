import { publicArticleLinks } from '../repositories/public'
import { siteOrigin } from '../utils/site'
export default defineEventHandler(async event => {
  if(useDb().get('SELECT id FROM users LIMIT 1')===undefined) throw createError({status:404})
  const site=siteOrigin()
  const routes=await cachedPublic('sitemap',()=>publicArticleLinks(useDb()).map(a=>({
    route:`/${a.id}.html`,lastmod:a.lastmod,
  })),30_000)
  setResponseHeader(event,'Content-Type','application/xml; charset=utf-8')
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${site}/</loc></url>${routes.map(a=>`<url><loc>${site}${a.route}</loc>${a.lastmod?`<lastmod>${new Date(a.lastmod).toISOString().slice(0,10)}</lastmod>`:''}</url>`).join('')}</urlset>`
})
