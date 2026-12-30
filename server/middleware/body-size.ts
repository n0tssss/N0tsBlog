const MAX=1024*1024*100
export default defineEventHandler(event=>{
 if(!event.path.startsWith('/api/')||!event.node.req.headers['content-length'])return
 if(Number(getRequestHeader(event,'content-length'))>MAX)throw createError({statusCode:413,statusMessage:'Payload Too Large'})
})
