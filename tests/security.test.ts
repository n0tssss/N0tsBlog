import {describe,it,expect} from 'vitest'
import {hashPassword,verifyPassword,renderArticleHtml,plainText,summarize,articleImages,hashToken} from '../server/utils/security'
import {menuTree} from '../server/repositories/manage'
import bcrypt from 'bcryptjs'
describe('legacy-compatible authentication and content safety',()=>{
 it('uses memory-hard salted hashes and still recognizes compatible MD5 fixtures',()=>{
  const hash=hashPassword('preview-auth-fixture'),second=hashPassword('preview-auth-fixture')
  expect(hash).toMatch(/^scrypt\$/);expect(hash).not.toBe(second)
  expect(verifyPassword('preview-auth-fixture',hash)).toEqual({ok:true,needsUpgrade:false})
  expect(verifyPassword('different-local-pass',hash).ok).toBe(false)
  const md5='cebcf87022639af36dce17a8e9dd5e22' // isolated MD5 test fixture, never used for production login
  expect(verifyPassword('n0ts-contributed-mdx-fixture',md5)).toEqual({ok:true,needsUpgrade:true})
 })
 it('verifies original Spring BCrypt hashes once and marks them for a scrypt upgrade',()=>{
  const legacy=bcrypt.hashSync('original-admin-legacy-password',4)
  expect(legacy).toMatch(/^\$2[aby]\$/)
  expect(verifyPassword('original-admin-legacy-password',legacy)).toEqual({ok:true,needsUpgrade:true})
  expect(verifyPassword('wrong-password',legacy)).toEqual({ok:false,needsUpgrade:true})
  expect(verifyPassword('anything','$2b$99$invalid')).toEqual({ok:false,needsUpgrade:false})
 })
 it('removes scripts, event handlers and arbitrary style even if legacy DB authored it',()=>{
  const s=renderArticleHtml('<div onclick="evil()" style="position:fixed"><b onmouseover="evil()">正文</b><img src=x onerror=evil()><iframe srcdoc="x"></iframe><style>body{display:none}</style></div>')
  expect(s).toContain('<b>正文</b>');expect(s).not.toMatch(/evil|display:none|iframe|onclick|style=/i)
 })
 it('strips active attributes and preserves safe formatting and prose',()=>{
  let s=renderArticleHtml('<p onclick="alert(1)">Hi <a href="https://example.com" onmouseover="x()">link</a></p><script>alert(1)</script><svg onload=alert(1)></svg><img src="javascript:alert(1)" onerror="x()"><img src="https://img.example/pic.png" onerror="alert(1)" alt="图" loading="lazy">')
  expect(s).not.toMatch(/script|alert|onerror|onclick|onmouseover|javascript/i)
  expect(s).toContain('href="https://example.com" rel="noopener noreferrer">link</a>')
  const payload='</code></span></p>';expect(safeAttributeTest(payload)).not.toContain('</code>')
 })
 it('creates plain-text summaries without injecting editor HTML',()=>{
  const text=plainText('<p>第一段 &amp; 思考</p><h2>标题</h2><p><img alt="图片描述"></p>')
  expect(text).toContain('第一段 & 思考');expect(text).not.toContain('<');expect(summarize(text,4)).toBe('第一段 ...')
 })
 it('preserves first explicit cover and de-duplicates images without unsafe protocols',()=>{
  const content='<img src="/covers/notes.svg"><img src="//evil.example/a.jpg"><img src="https://other.example/a.png"><img src="/covers/notes.svg">'
  expect(articleImages(content,'https://cover.example/a.png')).toEqual(['https://cover.example/a.png','/covers/notes.svg','https://other.example/a.png'])
 })
})


function safeAttributeTest(input:string){return renderArticleHtml('<img src="x" onerror="'+input+'" alt="x">')}
