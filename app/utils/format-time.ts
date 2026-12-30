export function formatArticleTime(value:string|null|undefined,withTime=false){
 const date=value?new Date(value):null
 if(!date||Number.isNaN(date.getTime()))return ''
 const parts=new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',...(withTime?{hour:'2-digit',minute:'2-digit',hourCycle:'h23'}:{} )}).formatToParts(date)
 const get=(type:string)=>parts.find(x=>x.type===type)?.value??''
 return `${get('year')}/${get('month')}/${get('day')}${withTime?' '+get('hour')+':'+get('minute'):''}`
}
