import { apiRoute } from '../../utils/api'
export default apiRoute(event=>{
 const db=useDb();requireViewer(event,db,2,false)
 const a=db.get<{pages:number}>('PRAGMA page_count'),b=db.get<{pageSize:number}>('PRAGMA page_size'),stats={pages:a?.pages??0,pageSize:b?.pageSize??0}
 const heap=process.memoryUsage()
 return {runtime:'node '+process.version,uptimeSeconds:Math.floor(process.uptime()),residentMemoryBytes:heap.rss,heapUsedBytes:heap.heapUsed,externalBytes:heap.external,databaseBytes:stats.pages*stats.pageSize,cache:cacheStats(),rendering:'Nuxt SSR with request-scoped data'}
})
