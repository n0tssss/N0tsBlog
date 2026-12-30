import { apiRoute } from '../../utils/api'
import { useDb, cachedPublic } from '../../utils/db'
import { publicArticle } from '../../repositories/public'
export default apiRoute(()=>cachedPublic('featured-top',()=>{
 const f=useDb().get<{articleId:number,asset:string,shortHeading:string,badge:string,enabled:number}>('SELECT articleId,asset,shortHeading,badge,enabled FROM featured WHERE slot=?','top')
 if(!f?.enabled)return null
 const a=publicArticle(useDb(),String(f.articleId))
 if(!a||['hasPassword','opening'].some(el=>Object.entries(a).some(([k,v])=>k===el&&v)))return null
 return {enabled:true,asset:f.asset,shortHeading:f.shortHeading,badge:f.badge,article:{id:a.id,title:a.title,images:a.images,introduction:a.introduction}}
}))
