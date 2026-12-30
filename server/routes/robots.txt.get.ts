import { siteOrigin } from '../utils/site'
export default defineEventHandler(event => {
  const site=siteOrigin()
  setResponseHeader(event,'Content-Type','text/plain; charset=utf-8')
  return `User-agent: *\nAllow: /\nDisallow: /manage\nDisallow: /api/\n\nSitemap: ${site}/sitemap.xml\n`
})
