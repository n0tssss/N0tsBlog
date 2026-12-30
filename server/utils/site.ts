/** Public site origin. NUXT_SITE_URL overrides runtimeConfig.siteUrl at runtime. */
export function siteOrigin() {
  const config = useRuntimeConfig() as { siteUrl?: string; public?: { siteUrl?: string } }
  return String(config.siteUrl || config.public?.siteUrl || 'http://localhost:3000').replace(/\/+$/, '')
}
