import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual, randomInt, randomUUID } from 'node:crypto'
import { fail } from '../domain/errors'
import { parse as htmlParser } from 'node-html-parser'
import bcrypt from 'bcryptjs'

export const hashToken = (value: string) => createHash('sha256').update(value).digest('hex')
export const constantEqual = (a: string, b: string) => {
  const aa = Buffer.from(a), bb = Buffer.from(b)
  return aa.length === bb.length && timingSafeEqual(aa, bb)
}
export function hashPassword(password: string) {
  const salt = randomBytes(16)
  return `scrypt$32768$8$1$${salt.toString('base64')}$${scryptSync(password, salt, 32, { N: 32768, r: 8, p: 1, maxmem: 48 * 1024 * 1024 }).toString('base64')}`
}

/** Legacy records are checked without executing a password hash on an explicit/dummy value. */
export function verifyPassword(password: string, stored: string): { ok: boolean; needsUpgrade: boolean } {
  const derived = stored.startsWith('scrypt$')
  try {
    let test: Buffer
    if (derived) {
      const [_, N, r, p, salt, hash] = stored.split('$')
      if (N !== '32768' || r !== '8' || p !== '1') return { ok: false, needsUpgrade: false }
      if (!salt || !hash) return { ok: false, needsUpgrade: false }
      const bytes = Buffer.from(salt, 'base64')
      test = scryptSync(password, bytes, 32, { N: 32768, r: 8, p: 1, maxmem: 48 * 1024 * 1024 })
      return { ok: constantEqual(test.toString('base64'), hash || ''), needsUpgrade: false }
    }
    // Accounts imported from the original Java service used Spring's BCrypt
    // (`$2a/$2b/$2y`). Verify them once, then localLogin transparently rotates
    // the account to memory-hard scrypt and revokes old sessions.
    if (/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(stored)) {
      const rounds = bcrypt.getRounds(stored)
      if (rounds < 4 || rounds > 15) return { ok: false, needsUpgrade: false }
      return { ok: bcrypt.compareSync(password, stored), needsUpgrade: true }
    }
    if (!/^[a-fA-F0-9]{32}$/.test(stored)) {
      // Do not reveal whether an account exists or whether its hash format is legacy.
      scryptSync(password, 'n0ts-invalid-credential', 32, { N: 32768, r: 8, p: 1, maxmem: 48 * 1024 * 1024 })
      return { ok: false, needsUpgrade: false }
    }
    const legacyHash = createHash('md5').update(password).digest()
    return { ok: timingSafeEqual(legacyHash, Buffer.from(stored, 'hex')), needsUpgrade: true }
  } catch { return { ok: false, needsUpgrade: false } }
}

export const readingSecret = (salt: string) => createHmac('sha256', process.env.NUXT_BACKUP_SECRET || '').update(salt).digest('base64url')
export const secureEqual = (password: string, stored: string) => Boolean(stored) && constantEqual(readingSecret(password), stored)
export const inviteCode = () => String(randomInt(0, 1_000_000)).padStart(6, '0')
export const inviteSubject = (purpose: string, email: string) => `${purpose}:${email.trim().toLowerCase()}`
export function issueReaderKey() {
  const token = randomBytes(32).toString('base64url')
  return { token, challenge: { id: randomUUID(), tokenHash: hashToken(token), code: inviteCode() } }
}
export function readingSecretFor(challenge: { tokenHash: string }, password: string, code: string) {
  return readingSecret(`${challenge.tokenHash}:${password}:${code}`)
}

/** Only accept URL syntax; never fetch uncached remote resources during rendering. */
export function safeUrl(url: string, allowImages = false) {
  if (/^(?:https?:\/\/)/i.test(url) || (allowImages && /^data:image\/(?:png|jpeg|webp|gif);base64,/i.test(url))) return url
  fail(400, '链接必须使用 http 或 https 协议', 'URL_NOT_ALLOWED')
}
export const escapeHtml = (text: string) => text.replace(/[&<>"']/g, char => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[char]!))

/**
 * Small, conservative allowlist for editor-authored post HTML. Existing imported
 * HTML stays in the DB as-is; active markup is discarded when served/diffed.
 */
export function renderArticle(html:string,allowInlineStyle=true){
 const rendered=renderArticleHtml(html,allowInlineStyle)
 const tree=htmlParser(rendered)
 for(const pre of tree.querySelectorAll('pre')){
  let text=pre.textContent.trim()
  const legacy=text.match(/^<code class=&quot;language-([\w-]+)&quot;>([\s\S]*)<\/code>$/i)
  if(legacy)text=legacy[2]!
  const inner=text.match(/^<code(?:\s+class="(language-[\w-]+)")?>([\s\S]*)<\/code>$/i)
  if(!inner)continue
  const language=allowInlineStyle&&inner[1]?inner[1]:'language-plaintext'
  pre.set_content('<code class="'+language+'">'+escapeHtml(inner[2]!)+'</code>')
 }
 return tree.toString()
}
export function renderArticleHtml(html:string,allowInlineStyle=true){
 // Only the library's HTML allowlist below emits markup. Raw code is already
 // readable as text (some imported content also contains its wrapper as text).
 if(allowInlineStyle)html=html.replace(/<pre>((?:(?!<\/pre>)[\s\S])*?)<\/pre>/gi,(_match,body)=>{
  const match=body.trim().match(/^&lt;code class=&quot;language-([\w-]+)&quot;&gt;([\s\S]*)&lt;\/code&gt;$/i)
  return match?'<pre><code class="language-'+match[1]+'">'+escapeHtml(match[2]!)+'</code></pre>':_match
 })
 const tree=htmlParser(html)
 const allowed=new Set(['a','p','br','h1','h2','h3','h4','h5','h6','blockquote','ul','ol','li','pre','code','strong','b','em','i','u','s','del','mark','hr','table','thead','tbody','tr','th','td','figure','figcaption'])
 const attrNames=new Set(['href','title','alt','colspan','rowspan','class','target','rel','data-lang'])
 const forbidden=new Set(['script','style','svg','iframe','object','embed','noscript','template','meta','link','xmp'])
const walk=(nodes:any[]):string=>nodes.map((node:any)=>{
  if(typeof node.rawText==='string'&&!node.rawTagName)return node.text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
 const n=String(node.rawTagName??'').toLowerCase()
  if(!n||forbidden.has(n))return ''
  if(n==='img'){
   const src=node.attributes?.src,alt=node.attributes?.alt??'',title=node.attributes?.title??''
   if(typeof src!=='string'||!/^(https?:|data:image\/(?:png|jpeg|webp|gif);base64,)/i.test(src))return ''
   return '<img src="'+escapeHtml(src)+'" alt="'+escapeHtml(String(alt))+'"'+(title?' title="'+escapeHtml(String(title))+'"':'')+' loading="lazy" decoding="async">'
  }
  const children=walk(node.childNodes??[])
  if(!allowed.has(n))return children
  let attributes=''
  const source:Record<string,string|undefined>=node.attributes??{}
  for(const [attr,value] of Object.entries(source) as [string,string][]){
   if(!attrNames.has(attr))continue
   if(attr==='href'&&!/^(https?:|mailto:|\/(?!\/)|#)/i.test(value))continue
   if(attr==='target'&&value!=='_blank')continue
   if(attr==='class'&&(value.length>200||!/^[\w\-: ]+$/.test(value)))continue
   if((attr==='colspan'||attr==='rowspan')&&!/^\d{1,3}$/.test(value))continue
   attributes+=' '+attr+'="'+escapeHtml(value)+'"'
  }
  if(allowInlineStyle&&['code','td','th'].includes(n)){
   const style=source.style
   if(style&&style.length<250&&/^[a-z0-9 #.%:,() /-]+$/i.test(style)&&/^[#\w\s;,().%()-]+$/.test(style)&&!/(?:url|expression|important|var\(|attr\(|@import)/i.test(style))attributes+=' style="'+style+'"'
  }
  if(['br','hr'].includes(n))return '<'+n+attributes+'>'
  if(n==='a'&&source.href&&/^https:\/\//i.test(source.href))attributes+=' rel="noopener noreferrer"'
  return '<'+n+attributes+'>'+children+'</'+n+'>'
 }).join('')
 return walk(tree.childNodes??[])
}
export function plainText(html:string){
 return html.replace(/<img\b[^>]*\balt\s*=\s*(["'])(.*?)\1[^>]*>/gi,'$2')
  .replace(/<\/(?:p|li|h[1-6]|blockquote|pre)>|<br\s*\/?\s*>/gi,'\n').replace(/<[^>]*>/g,'')
  .replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&').replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/&quot;/gi,'"').replace(/&#39;/gi,"'")
  .replace(/\r\n?/g,'\n').replace(/[ \t]+/g,' ').replace(/\n{3,}/g,'\n\n').trim()
}
export function summarize(text:string,limit:number){
 const chars=Array.from(text);return chars.length>limit?chars.slice(0,limit).join('')+'...':text
}
export function articleImages(content:string,cover:string){
 const images:string[]=[]
 for(const image of htmlParser(content).querySelectorAll('img')){
  const src=image.attributes.src
  if(src&&!images.includes(src)&&/^(https?:\/\/|\/(?!\/)|data:image\/(?:png|jpeg|webp|gif);base64,)/i.test(src))images.push(src)
 }
 if(cover&&!images.includes(cover))images.unshift(cover)
 return images
}

/** Store an HMAC key derived with the deployment's private server secret. */
export function articleCompartmentKey(secret:string,password:string){
 if(!process.env.NUXT_BACKUP_SECRET)return null
 return createHmac('sha256',readingSecret(secret)).update(password).digest().subarray(0,32)
}
