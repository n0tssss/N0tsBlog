export default defineEventHandler(event => {
  const u=getRequestURL(event)
  const csp = event.path.startsWith('/manage') || event.path.startsWith('/auth') || event.path.startsWith('/comments')
    ? "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'"
    : "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://cdn.bootcdn.net; img-src 'self' data: blob: https: http:; font-src 'self' data: https://cdn.bootcdn.net; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'"
  setResponseHeaders(event,{
    'Content-Security-Policy': csp, 'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin',
    'Permissions-Policy':'camera=(), microphone=(), geolocation=()',
    ...(event.path.startsWith('/api/') ? { 'Cache-Control': 'no-store' } : {}),
  })
  if(event.path.startsWith('/api/public/') && event.path!=='/api/public/comments') {
    // Article bodies can contain externally hosted images. The request itself
    // is same-origin; JSON responses never allow MIME sniffing.
    if(u.pathname==='/api/public/config') setResponseHeader(event,'Cache-Control','public, max-age=15, stale-while-revalidate=30')
  }
})
