import type { Category } from '#shared/types'

/** Per-request cached global reads. Never put a site ref at module scope. */
export const useSite = () => useAsyncData('site-chrome:p3', async () => {
  const [site, header, footer] = await Promise.all([
    // The Nitro API uses the canonical {code,msg,data} envelope; unwrap both
    // the envelope and the public config DTO so chrome never renders blanks.
    $fetch<any>('/api/public/config').then(r=>{const payload=r?.data??r;return {config:payload?.config??payload??{},siteUrl:payload?.siteUrl??''}}).catch(()=>({config:{},siteUrl:''})),
    $fetch<any>('/api/public/menu-headers', { query: { mark: 'header' } }).then(r=>Array.isArray(r?.data)?r.data:[]).catch(() => []),
    $fetch<any>('/api/public/menu-headers', { query: { mark: 'footer' } }).then(r=>Array.isArray(r?.data)?r.data:[]).catch(() => []),
  ])
  return { config: site.config, header, footer, siteUrl: site.siteUrl }
})
export const useCategories = () => useAsyncData('public-categories', () => $fetch<any>('/api/public/categories').then(r=>Array.isArray(r?.data)?r.data:[]), { default: () => [] })
export const useTheme = () => useState<'light' | 'dark'>('theme-supported', () => 'light')
export const usePublicSearch = (input: { title?: string; classifyAlias?: string; tagAlias?: string; pageIndex?: number; order?: string }) => {
  const route = useRoute()
  const query = computed(() => ({ ...input, pageIndex: Math.max(1, Number(route.query.page) || 1) }))
  return useAsyncData(() => 'public-list:'+JSON.stringify(query.value), async () => { try{return $fetch<any>('/api/public/articles', { query: query.value }).then(r=>r?.data??{})}catch{return {rows:[],totalSize:0,totalPage:0,pageIndex:1,pageSize:12,latest:null}} }, { watch:[query], default:() => ({ rows:[],totalSize:0,totalPage:0,pageIndex:1,pageSize:12,latest:null }) })
}
export const localeTime = (value: string | null | undefined, withTime=false) => {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', year:'numeric', month:'2-digit', day:'2-digit', ...(withTime?{hour:'2-digit',hour12:false,minute:'2-digit'}:{}) }).format(date)
}
export const initialsAvatar = (name:string) => `/api/public/avatar?name=${encodeURIComponent(name)}`
