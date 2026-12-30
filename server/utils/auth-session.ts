import {getCookie} from 'h3'
import {COOKIE} from './auth'
import {hashToken} from './security'
import type {H3Event} from 'h3'
import type {DB} from '../database/connection'
/** Common token verification for browser routes; every operation checks its own role, origin and CSRF. */
export function getCurrentSession(event:H3Event,db:DB){
 const token=getCookie(event,COOKIE)
 if(!token||token.length>400)return
 const rows:Array<{id:string,userId:number,csrf:string,expiresAt:number,revoked:number}>=db.all('SELECT id,userId,csrf,expiresAt,revoked FROM sessions WHERE revoked=0 ORDER BY createdAt DESC LIMIT 500')
 return rows.find(row=>row.id===hashToken(token)&&row.expiresAt>Date.now())
}
