import {renderArticle,renderArticleHtml,plainText,summarize,articleImages} from '../server/utils/security'
import {describe,it,expect} from 'vitest'
describe('content normalization',()=>{
 it('keeps harmless HTML but drops injected scripts, events and unsafe protocols',()=>{
  const s=renderArticleHtml('<p onclick="no()">Hi <a href="https://safe.example" onmouseover="no()">link</a><a href="javascript:no()">bad</a></p><script>no()</script><svg onload="no()"/><img src="javascript:no()" onerror="no()"><img src="https://img.example/pic.png" onerror="no()" alt="图" loading="lazy">')
  expect(s).not.toMatch(/script|onerror|onclick|onmouseover|onload|javascript/i)
  expect(s).toContain('<a href="https://safe.example" rel="noopener noreferrer">link</a>')
  expect(s).toContain('loading="lazy"')
  expect(s).toContain('alt="图"')
 })
 it('preserves quotes in text content as well as escaping HTML markup',()=>{
  const s=renderArticleHtml('a &lt;b&gt; &amp; "ok"')
  expect(s).toContain('&lt;b&gt;');expect(s).toContain('&amp;');expect(s).toContain('&quot;ok&quot;')
 })
 it('decodes legacy escaped code markup into safe highlighted-ready DOM', () => {
  const escaped='<pre>&lt;code class="language-ts"&gt;const x = &amp;&amp; (a &lt; b);&lt;/code&gt;</pre>'
  const out=renderArticle(escaped)
  expect(out).toContain('<pre><code class="language-ts">');expect(out).toContain('const x = &amp;&amp; (a &lt; b);')
  expect(out).not.toContain('<script');expect(renderArticle(escaped)).toContain('language-ts');expect(renderArticle('<code>plain</code>')).toContain('<code>plain</code>')
  expect(renderArticle('<pre><code class="language-ts">plain &lt;script&gt;x&lt;/script&gt;</code></pre>')).not.toMatch(/<script\b/i)
 })
 it('normalizes prose, summaries and cover images',()=>{
  const text=plainText('<p>第一段 &amp; 思考</p><h2>标题</h2><p><img alt="图片描述"></p>')
  expect(text).toContain('第一段 & 思考');expect(text).not.toContain('<');expect(summarize(text,4)).toBe('第一段 ...')
  const images=articleImages('<img src="/covers/notes.svg"><img src="//evil.example/no.jpg"><img src="https://assets.example/a.jpg"><img src="/covers/notes.svg">','')
  expect(images).toEqual(['/covers/notes.svg','https://assets.example/a.jpg'])
 })
})
