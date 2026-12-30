// Real-browser verification of public content switching: URL-backed deep links,
// cached DOM/state, stationary card/chrome, inner article reveal and scroll restoration.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),scratch=mkdtempSync(join(tmpdir(),'n0ts-navigation-'))
const port=await new Promise(ok=>{const s=createServer();s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>ok(p))})}),address=`http://127.0.0.1:${port}`
const browserPath=process.env.BROWSER_PATH||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
if(!browserPath)throw Error('Set BROWSER_PATH to a local Chromium-based browser executable.')
const server=spawn(process.execPath,[join(root,'.output/server/index.mjs')],{cwd:root,env:{...process.env,PORT:String(port),HOST:'127.0.0.1',NODE_ENV:'production',NITRO_PRESET:'preview-fixture',NUXT_DATABASE_PATH:join(scratch,'navigation.sqlite'),NUXT_SITE_URL:address,NODE_NO_WARNINGS:'1',NUXT_BACKUP_SECRET:'test-only-navigation-secret-32-characters'},stdio:['ignore','ignore','pipe']})
let serverLog='';server.stderr.on('data',d=>serverLog+=d.toString())
let browser;const passed=[];const pageErrors=[]
async function check(name,fn){try{await fn();passed.push(name);console.log('PASS',name)}catch(e){console.error('FAIL',name,e.message);process.exitCode=1}}
function wait(ms){return new Promise(r=>setTimeout(r,ms))}
async function settled(page,pathname){
 await page.waitForFunction(expected=>location.pathname===expected&&document.querySelectorAll('.page-main>[id]').length===1,pathname,{timeout:6000})
 await page.waitForTimeout(380)
}
async function trace(page,duration,action){
 await page.evaluate(ms=>{
  window.__contentTrace=[]
  const start=performance.now()
  const rect=el=>{if(!el)return null;const r=el.getBoundingClientRect();return{x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}}
  function snap(){
   const sc=document.querySelector('#__nuxt'),hr=document.querySelector('#header'),main=document.querySelector('.page-main'),side=document.querySelector('#sidebar')
   const roots=[...document.querySelectorAll('.page-main>[id]')]
   const inner={}
   for(const [key,selector] of [['title','#title'],['content','#content'],['lock','#lockPanel'],['comments','#comments']]){
    const el=rootNode=>rootNode?.querySelector('#contentBox > '+selector)
    const node=roots.length===1?el(roots[0]):null
    if(node){const s=getComputedStyle(node);inner[key]={opacity:Number(s.opacity),name:s.animationName}}
   }
   window.__contentTrace.push({
    t:Math.round(performance.now()-start),url:location.pathname,outer:Math.round(sc?.scrollTop??0),
    chrome:document.querySelector('.public-layer')?.dataset.chromeProbe??null,
    main:rect(main),sidebar:rect(side),headerRect:rect(hr),
    roots:roots.map(el=>{const s=getComputedStyle(el),r=rect(el);return{id:el.id,cls:el.className,pos:s.position,transform:s.transform,opacity:s.opacity,x:r.x,y:r.y,w:r.w,h:r.h,home:el.querySelector('#articleList')?.dataset.keepProbe??null,title:el.querySelector('#title')?.textContent??null,profile:el.querySelector('#me .adminName')?.textContent??null,button:!!el.querySelector('.article-back'),overflowX:document.documentElement.scrollWidth>innerWidth}}),
    inner
   })
   if(performance.now()-start<ms)requestAnimationFrame(snap)
  }
  requestAnimationFrame(snap)
 },duration)
 await action();await page.waitForTimeout(duration+120);return page.evaluate(()=>window.__contentTrace)
}
function near(a,b,tolerance=1){return Math.abs(a-b)<=tolerance}
function assertStationary(frames,{chrome='CHROME_A',excludeSide=false}={}){
 assert.ok(frames.length>=6,'rAF trace must cover the transition window')
 for(const f of frames){
  assert.ok(f.roots.length<=1,'old and new pages must never stack as sliding overlays, got '+JSON.stringify(f.roots.map(r=>r.id)))
  assert.equal(f.chrome,chrome,'the persistent public chrome must be the same DOM instance')
  assert.deepEqual(f.main,excludeSide?f.main:{x:410,y:f.main.y,w:920,h:f.main.h},'content column must stay at its original desktop x/width')
  assert.deepEqual(f.sidebar,{x:110,y:f.sidebar.y,w:300,h:f.sidebar.h},'sidebar must never be covered or moved')
  for(const r of f.roots){
   assert.ok(!/\bstack-(?:forward|back)\b/.test(r.cls),'legacy horizontal-stack transition class must never appear: '+r.cls)
   assert.ok(['static','relative'].includes(r.pos),'routed root must stay in normal document flow, not absolute overlay: '+r.id+' '+r.pos)
   assert.equal(r.transform,'none','routed root must not translate/slide: '+r.id+' '+r.transform)
   assert.equal(r.opacity,'1','only inner article content may animate opacity, not the page root: '+r.id)
   assert.equal(r.overflowX,false,'no horizontal page overflow')
   if(r.id==='articleInfo'){assert.equal(r.x,410,'article card must remain in the content column');assert.equal(r.w,920,'article card must keep its desktop width');assert.equal(r.button,true)}
  }
 }
}
try{
 for(let i=0;;i++){try{if((await fetch(address+'/api/public/config')).ok)break}catch{}if(i>140||server.exitCode!==null)throw Error('Preview server did not start: '+serverLog.slice(-1400));await wait(100)}
 browser=await chromium.launch({executablePath:browserPath,headless:true,args:['--no-sandbox']})
 const context=await browser.newContext({viewport:{width:1440,height:1000},locale:'zh-CN',timezoneId:'Asia/Shanghai'}),page=await context.newPage()
 page.on('pageerror',e=>{pageErrors.push(e.message);console.error('PAGEERROR',e.message.slice(0,180))})
 await page.goto(address+'/',{waitUntil:'networkidle'});await page.waitForTimeout(900)
 await page.evaluate(()=>{document.querySelector('#__nuxt').scrollTop=179;document.querySelector('#articleList').dataset.keepProbe='HOME_A';document.querySelector('.public-layer').dataset.layerProbe='ROOT_A';document.querySelector('.public-layer').dataset.chromeProbe='CHROME_A';document.querySelector('#header').dataset.headerProbe='HEADER_A'})
 await page.locator('.tools.search input').fill('保留这段输入');await page.waitForTimeout(150)
 const savedHome=await page.evaluate(()=>({scroll:document.querySelector('#__nuxt').scrollTop,uuid:document.querySelector('#articleList')?.dataset.keepProbe,token:(window.__navigationProbe=crypto.randomUUID())}))
 assert.equal(savedHome.scroll,179)
 await check('opening an article replaces only the inner content in place; the card and sidebar never slide or overlay',async()=>{
  const frames=await trace(page,850,()=>page.evaluate(()=>document.querySelector('#articleList .articleLink').click()))
  assert.equal(page.url(),address+'/1.html');assert.equal(await page.evaluate(()=>window.__navigationProbe),savedHome.token,'document must not reload');assert.match(await page.title(),/^把日常写成可被发现的内容 \| N0ts Blog/);assert.match(await page.locator('#title').innerText(),/把日常写成可被发现的内容/)
  assertStationary(frames)
  const articleFrames=frames.filter(f=>f.roots.some(r=>r.id==='articleInfo'))
  const firstArticle=frames.findIndex(f=>f.roots.some(r=>r.id==='articleInfo'))
  assert.ok(firstArticle>0,'trace starts on the homepage before the click')
  assert.ok(articleFrames.length>=3,'the article card is already rendered at its final location while its inner content reveals')
  assert.equal(frames.slice(firstArticle).some(f=>f.roots.some(r=>r.id==='articleBody')),false,'opening an article must not leave the homepage sliding underneath the new page')
  // Only inner children of the stationary card animate. Title and body fade in
  // place, so their computed opacity passes through intermediate values.
  const titleOps=articleFrames.map(f=>f.inner.title?.opacity).filter(Number.isFinite),bodyOps=articleFrames.map(f=>f.inner.content?.opacity).filter(Number.isFinite)
  assert.ok(titleOps.length>=3&&Math.min(...titleOps)<0.98,'article title should reveal inside the card: '+JSON.stringify(titleOps))
  assert.ok(bodyOps.length>=3&&Math.min(...bodyOps)<0.98,'article body should reveal inside the card: '+JSON.stringify(bodyOps))
  assert.ok(articleFrames.every(f=>(f.inner.title?.name??'').includes('article-inner-in')||f.t>300),'the inner title uses the local fade keyframe')
  assert.ok(Math.max(...titleOps)>=0.999,'inner title finishes fully visible')
  const settledCard=articleFrames.at(-1)
  assert.ok(near(settledCard.outer,0),'the new article opens at the top of the document, got '+settledCard.outer)
  await settled(page,'/1.html');assert.equal(await page.locator('.page-main>[id]').count(),1);assert.equal(await page.locator('.page-main>#articleInfo').count(),1);assert.equal(await page.locator('.page-main>#articleBody').count(),0);assert.equal(await page.locator('#articleInfo>.article-back').count(),1);assert.equal(await page.locator('.article-back').isVisible(),true);assert.match(await page.locator('.article-back').innerText(),/返回列表/)
  assert.equal(await page.evaluate(()=>({chrome:document.querySelector('.public-layer').dataset.chromeProbe,center:document.querySelector('.public-layer').dataset.layerProbe,header:document.querySelector('#header').dataset.headerProbe})).then(x=>x.chrome+'/'+x.center+'/'+x.header),'CHROME_A/ROOT_A/HEADER_A')
  const resting=await page.locator('.page-main>#articleInfo').evaluate(el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return{x:Math.round(r.x),y:Math.round(r.y),width:Math.round(r.width),pos:s.position,transform:s.transform,opacity:s.opacity,overflowX:document.documentElement.scrollWidth>innerWidth,titleOpacity:getComputedStyle(el.querySelector('#contentBox > #title')).opacity,bodyOpacity:getComputedStyle(el.querySelector('#contentBox > #content')).opacity}})
  assert.deepEqual(resting,{x:410,y:195,width:920,pos:'relative',transform:'none',opacity:'1',overflowX:false,titleOpacity:'1',bodyOpacity:'1'})
 })
 await page.evaluate(()=>{document.querySelector('#__nuxt').scrollTop=120});await page.waitForTimeout(200);assert.equal(await page.evaluate(()=>Math.round(document.querySelector('#__nuxt').scrollTop)),120)
 await check('Back updates content in place and restores cached homepage scroll, search input and the same persistent chrome',async()=>{
  const frames=await trace(page,600,()=>page.evaluate(()=>history.back()))
  assert.equal(page.url(),address+'/');assert.match(await page.title(),/^N0ts Blog - 把思考留给时间$/);assert.match(await page.locator('#articleList .articleLink').first().innerText(),/把日常写成可被发现的内容/)
  assertStationary(frames)
  assert.equal(frames.some(f=>f.roots.length===2),false,'Back must not render a sliding exit sheet over the list')
  const firstHome=frames.findIndex(f=>f.roots.some(r=>r.id==='articleBody'))
  assert.ok(firstHome>0,'trace starts on the article before browser Back')
  assert.equal(frames.slice(firstHome).some(f=>f.roots.some(r=>r.id==='articleInfo')),false,'after navigation only homepage content remains')
  await settled(page,'/');assert.equal(await page.locator('.page-main>[id]').count(),1);assert.equal(await page.locator('#articleInfo').count(),0);assert.equal(await page.locator('.article-back').count(),0)
  const restored=await page.evaluate(()=>({scroll:document.querySelector('#__nuxt').scrollTop,marker:document.querySelector('#articleList').dataset.keepProbe,root:document.querySelector('.public-layer').dataset.layerProbe,chrome:document.querySelector('.public-layer').dataset.chromeProbe,header:document.querySelector('#header').dataset.headerProbe,input:document.querySelector('.tools.search input').value,token:window.__navigationProbe}))
  assert.equal(restored.scroll,179);assert.equal(restored.marker,'HOME_A');assert.equal(restored.root,'ROOT_A');assert.equal(restored.chrome,'CHROME_A');assert.equal(restored.header,'HEADER_A');assert.equal(restored.input,'保留这段输入');assert.equal(restored.token,savedHome.token,'same SPA document')
 })
 await check('Forward restores the cached article in place; the visible Back button in that stationary card returns to saved list scroll',async()=>{
  const frames=await trace(page,750,()=>page.evaluate(()=>history.forward()));await settled(page,'/1.html')
  assertStationary(frames)
  assert.equal(await page.locator('.page-main>#articleInfo').count(),1);assert.match(await page.locator('#title').innerText(),/把日常写成可被发现的内容/)
  assert.equal(await page.evaluate(()=>document.querySelector('#__nuxt').scrollTop),120,'article history entry restores saved offset 120');assert.equal(await page.evaluate(()=>document.querySelector('.tools.search input').value),'保留这段输入','persistent chrome search input survives')
  // Click the real in-article Back button, not browser history directly.
  const back=await trace(page,700,()=>page.evaluate(()=>document.querySelector('#articleInfo>.article-back').click()));await settled(page,'/')
  assertStationary(back);assert.equal(page.url(),address+'/');assert.equal(await page.evaluate(()=>document.querySelector('#__nuxt').scrollTop),179);assert.equal(await page.locator('.tools.search input').inputValue(),'保留这段输入');assert.equal(await page.locator('.public-layer').getAttribute('data-chrome-probe'),'CHROME_A');assert.equal(await page.locator('.page-main>#articleBody').count(),1)
 })
 await check('multi-level history: home -> category -> article -> Back button -> Back preserves each cached content and scroll without sliding',async()=>{
  const group=page.locator('.menus > ul > li:nth-child(2)');await group.locator(':scope > p').hover();await page.waitForTimeout(250)
  const toCategory=await trace(page,700,()=>page.evaluate(()=>document.querySelector('.menus .children a').click()));await settled(page,'/category/frontend')
  assert.match(await page.title(),/^分类页面 \| N0ts Blog/);assert.match(await page.locator('#articleList .searchText').innerText(),/分类一共有/);assertStationary(toCategory);assert.equal(toCategory.some(f=>f.roots.some(r=>r.id==='category')),true,'category content replaced homepage in place')
  await page.evaluate(()=>{document.querySelector('#articleList').dataset.catProbe='CAT_B';document.querySelector('#__nuxt').scrollTop=40});await page.waitForTimeout(180);const catScroll=await page.evaluate(()=>document.querySelector('#__nuxt').scrollTop);assert.ok(catScroll>=30&&catScroll<=50,'category saved scroll '+catScroll)
  const toArticle=await trace(page,700,()=>page.evaluate(()=>document.querySelector('#articleList .articleLink').click()));await settled(page,'/1.html');assertStationary(toArticle);assert.equal(await page.evaluate(()=>document.querySelector('#__nuxt').scrollTop),0)
  const toBack=await trace(page,700,()=>page.evaluate(()=>document.querySelector('#articleInfo>.article-back').click()));await settled(page,'/category/frontend');assertStationary(toBack);assert.equal(await page.locator('#articleList').getAttribute('data-cat-probe'),'CAT_B');assert.ok(near(await page.evaluate(()=>document.querySelector('#__nuxt').scrollTop),catScroll));assert.equal(await page.locator('#articleList .articleBox.waterfall').count(),1);assert.ok(await page.locator('#articleList .articleLink').count()>0)
  const homeBack=await trace(page,700,()=>page.evaluate(()=>history.back()));await settled(page,'/');assertStationary(homeBack);const home=await page.evaluate(()=>({scroll:document.querySelector('#__nuxt').scrollTop,marker:document.querySelector('#articleList').dataset.keepProbe,chrome:document.querySelector('.public-layer').dataset.chromeProbe,header:document.querySelector('#header').dataset.headerProbe,input:document.querySelector('.tools.search input').value}));assert.equal(home.scroll,179);assert.equal(home.marker,'HOME_A');assert.equal(home.chrome,'CHROME_A');assert.equal(home.header,'HEADER_A');assert.equal(home.input,'保留这段输入')
 })
 await context.close()
 await check('mobile: one-line summaries remain, and opening/returning switches content in place without horizontal motion or overflow',async()=>{
  const mobileContext=await browser.newContext({viewport:{width:390,height:844},locale:'zh-CN',timezoneId:'Asia/Shanghai'}),mobile=await mobileContext.newPage();mobile.on('pageerror',e=>pageErrors.push(e.message));await mobile.goto(address+'/',{waitUntil:'networkidle'});await mobile.waitForTimeout(750)
  const typography=await mobile.locator('#articleList .articleBox.articleRow .introduction').evaluateAll(nodes=>nodes.map(n=>{const s=getComputedStyle(n),r=n.getBoundingClientRect();return{textOverflow:s.textOverflow,whiteSpace:s.whiteSpace,overflow:s.overflow,height:r.height,truncated:n.scrollWidth>n.clientWidth}}).filter(x=>x.height>0));assert.ok(typography.length>=2,'initially visible mobile cards are measured: '+JSON.stringify(typography));for(const t of typography){assert.equal(t.textOverflow,'ellipsis');assert.equal(t.whiteSpace,'nowrap');assert.equal(t.overflow,'hidden');assert.ok(t.height>=20&&t.height<=25,'one line only: '+JSON.stringify(typography));assert.equal(t.truncated,true)}
  await mobile.evaluate(()=>{document.querySelector('#__nuxt').scrollTop=120;document.querySelector('#articleList').dataset.mobileHome='MOBILE_HOME';document.querySelector('#articleList').dataset.keepProbe='MOBILE_HOME';document.querySelector('.public-layer').dataset.chromeProbe='MOBILE_CHROME'})
  const forward=await trace(mobile,850,()=>mobile.evaluate(()=>document.querySelector('#articleList .articleBox.articleRow .articleLink').click()));await settled(mobile,'/1.html')
  assert.ok(forward.length>=6)
  for(const f of forward){assert.equal(f.chrome,'MOBILE_CHROME');assert.ok(f.roots.length<=1,'mobile must never show two stacked route roots');assert.equal(f.main.x,15,'mobile content column stays at x15');assert.equal(f.main.w,360,'mobile content column keeps 360px width');for(const r of f.roots){assert.ok(!/\bstack-(?:forward|back)\b/.test(r.cls));assert.ok(['static','relative'].includes(r.pos));assert.equal(r.transform,'none');assert.equal(r.overflowX,false);if(r.id==='articleInfo'){assert.equal(r.x,15);assert.equal(r.w,360)}}}
  const mArticle=forward.filter(f=>f.roots.some(r=>r.id==='articleInfo'));const mOps=mArticle.map(f=>f.inner.title?.opacity).filter(Number.isFinite);assert.ok(mOps.length>=3&&Math.min(...mOps)<0.98,'mobile reveals only the inner article content: '+JSON.stringify(mOps));assert.equal(await mobile.evaluate(()=>document.querySelector('#__nuxt').scrollTop),0);assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth>innerWidth||document.querySelector('#__nuxt').scrollWidth>innerWidth),false,'no horizontal overflow after in-place article change')
  const button=await mobile.locator('#articleInfo>.article-back').boundingBox();assert.ok(button&&button.x>=0&&button.x+button.width<=390&&button.height>=36,'mobile Back control fits viewport');assert.equal(await mobile.locator('#contentBox #title').evaluate(e=>getComputedStyle(e).paddingRight),'94px');assert.equal(await mobile.locator('#articleInfo').evaluate(e=>{const r=e.getBoundingClientRect();return Math.round(r.x)+'/'+Math.round(r.width)}),'15/360')
  await mobile.evaluate(()=>document.querySelector('#__nuxt').scrollTop=100);await mobile.waitForTimeout(120)
  const back=await trace(mobile,700,()=>mobile.evaluate(()=>document.querySelector('#articleInfo>.article-back').click()));await settled(mobile,'/')
  for(const f of back){assert.equal(f.chrome,'MOBILE_CHROME');assert.ok(f.roots.length<=1);assert.equal(f.main.x,15);assert.equal(f.main.w,360);for(const r of f.roots){assert.ok(['static','relative'].includes(r.pos));assert.equal(r.transform,'none');assert.equal(r.overflowX,false)}}
  assert.equal(await mobile.evaluate(()=>Math.round(document.querySelector('#__nuxt').scrollTop)),120);assert.equal(await mobile.locator('#articleList').getAttribute('data-mobile-home'),'MOBILE_HOME');assert.equal(await mobile.locator('.public-layer').getAttribute('data-chrome-probe'),'MOBILE_CHROME');await mobileContext.close()
 })
 await check('a copied article URL opens the real article from database on a cold visit with no SPA stack',async()=>{
  const sharedUrl=address+'/1.html';const contextA=await browser.newContext({viewport:{width:1200,height:900}}),viewer=await contextA.newPage();viewer.on('pageerror',e=>pageErrors.push(e.message));const response=await viewer.goto(sharedUrl,{waitUntil:'networkidle'});assert.equal(response.status(),200);await viewer.waitForTimeout(800)
  assert.equal(viewer.url(),sharedUrl);assert.equal(await viewer.locator('.page-main>[id]').count(),1);assert.equal(await viewer.locator('.page-main>#articleInfo').count(),1);assert.match(await viewer.title(),/^把日常写成可被发现的内容 \| N0ts Blog/);assert.match(await viewer.locator('#content').innerText(),/一篇文章，两种读者/);assert.match(await viewer.locator('#comments .list').innerText(),/小满[\s\S]*一起慢慢写/);assert.equal(await viewer.locator('#articleList').count(),0)
  // Open the same copied URL in a completely separate browser profile, like sending it to a friend.
  const contextB=await browser.newContext({viewport:{width:390,height:844}}),friend=await contextB.newPage();friend.on('pageerror',e=>pageErrors.push(e.message));const second=await friend.goto(sharedUrl,{waitUntil:'networkidle'});assert.equal(second.status(),200);assert.match(await friend.locator('#title').innerText(),/把日常写成可被发现的内容/);assert.match(await friend.locator('#content').innerText(),/从正文到摘要/);assert.match(await friend.locator('#comments .list').innerText(),/很有启发/);assert.equal(await friend.locator('#articleList').count(),0);assert.equal(await friend.locator('#header').isVisible(),true);const mobileBack=await friend.locator('.article-back').boundingBox();assert.ok(mobileBack&&mobileBack.x>=0&&mobileBack.x+mobileBack.width<=390&&mobileBack.height>=36,'mobile Back control stays inside the viewport');assert.equal(await friend.locator('#title').evaluate(e=>getComputedStyle(e).paddingRight),'94px','mobile title reserves room for the Back control')
  await contextA.close();await contextB.close()
 })
 await check('shared category/search links are server-rendered and back from direct article returns to list correctly',async()=>{
  const contextC=await browser.newContext({viewport:{width:1440,height:1000}}),visitor=await contextC.newPage();visitor.on('pageerror',e=>pageErrors.push(e.message));await visitor.goto(address+'/category/frontend',{waitUntil:'networkidle'});assert.equal(await visitor.locator('.page-main>[id]').count(),1);assert.match(await visitor.locator('#articleList .searchText').innerText(),/前端.*分类一共有\s*1\s*篇文章/);await visitor.locator('#articleList .articleLink').first().click();await settled(visitor,'/1.html');assert.match(await visitor.locator('#title').innerText(),/把日常写成可被发现的内容/);await visitor.goBack();await settled(visitor,'/category/frontend');assert.match(await visitor.locator('#articleList .searchText').innerText(),/前端.*分类一共有\s*1\s*篇/);assert.equal(await visitor.locator('.page-main>#category').count(),1);await visitor.goto(address+'/search?s=%E7%A8%8B%E5%BA%8F',{waitUntil:'networkidle'});assert.match(await visitor.locator('#articleList .searchText').innerText(),/程序.*搜索结果共有/);await contextC.close()
 })
 assert.deepEqual(pageErrors,[])
 console.log('Navigation & sharing checks:',passed.length,'passed')
}catch(e){console.error(e.stack||e.message);console.error(serverLog.slice(-1400).replaceAll('!preview-disabled!','[redacted]'));process.exitCode=1}
finally{await browser?.close();server.kill();if(server.exitCode===null)await once(server,'exit').catch(()=>{});rmSync(scratch,{recursive:true,force:true})}
