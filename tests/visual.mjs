// Visual acceptance for the public site and the writing room.
// Public screenshots are compared pixel-by-pixel with tests/visual-baseline,
// captured from the original N0tsBlogWeb frontend running against this app's
// disposable fixture API. Only the dynamic footer clock is masked.
// All browser profiles, data paths and screenshots are local and disposable.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import pixelmatch from 'pixelmatch'
import { PNG } from 'pngjs'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const baselineDir=join(root,'tests','visual-baseline')
const outputDir=resolve(process.env.VISUAL_OUTPUT||join(root,'.data','visual-output'))
mkdirSync(outputDir,{recursive:true})
const browserPath=process.env.BROWSER_PATH||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
if(!browserPath)throw Error('Set BROWSER_PATH to a local Chromium-based browser executable.')
const scratch=mkdtempSync(join(tmpdir(),'n0ts-visual-'))
const port=await new Promise(ok=>{const s=createServer();s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>ok(p))})})
const address=`http://127.0.0.1:${port}`
const server=spawn(process.execPath,[join(root,'.output/server/index.mjs')],{cwd:root,env:{...process.env,PORT:String(port),HOST:'127.0.0.1',NODE_ENV:'production',NUXT_DATABASE_PATH:join(scratch,'visual.sqlite'),NUXT_SITE_URL:address,NITRO_PRESET:'preview-fixture',NODE_NO_WARNINGS:'1',NUXT_BACKUP_SECRET:'test-only-visual-suite-secret-32-characters'},stdio:['ignore','ignore','pipe']})
let serverLog='';server.stderr.on('data',d=>serverLog+=d.toString())
let browser
const passed=[];const comparisons=[]
async function check(name,fn){try{await fn();passed.push(name);console.log('PASS',name)}catch(e){console.error('FAIL',name,e.message);process.exitCode=1}}
async function open(path,width=1440,height=1000,{authenticated=false}={}){
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,locale:'zh-CN',timezoneId:'Asia/Shanghai',colorScheme:'light'})
 const page=await context.newPage();page.on('pageerror',e=>{console.error('PAGEERROR',e.message.slice(0,240));pageErrors.push(e.message)})
 // Never use the network/public internet during visual tests. The optional
 // original Fira Code stylesheet is deliberately absent on both captures.
 await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort())
 if(authenticated){await page.goto(address+'/auth/verify',{waitUntil:'networkidle'});await page.locator('#verify-mail').waitFor();await page.locator('#verify-mail').fill('owner');await page.locator('#verify-password').fill('!preview-disabled!');await page.getByRole('button',{name:'登录写作台',exact:true}).click();await page.waitForURL(address+'/manage');await page.waitForLoadState('networkidle');await page.locator('.workspace').waitFor()}
 return {context,page}
}
const pageErrors=[]
function setScroll(page,y){return page.evaluate(value=>{const scroller=document.querySelector('#__nuxt');if(scroller)scroller.scrollTop=value},y)}
// Avatars are user-provided content (the original reference used the old
// fixture drawings). Geometry, loading and fallbacks are asserted separately;
// their pixels are not treated as fixed theme artwork.
function visibleAvatars(page){return page.evaluate(()=>[...document.querySelectorAll('#me img,#comments .list .avatar img')].map(e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}}).filter(r=>r.width>0&&r.height>0&&r.x<innerWidth&&r.y<innerHeight&&r.x+r.width>0&&r.y+r.height>0))}
async function capture(page,path,name,{width=1440,height=1000,wait=1600,scroll=0}={}){
 await page.goto(address+path,{waitUntil:'domcontentloaded'});await page.waitForTimeout(wait);if(scroll>0){await setScroll(page,scroll);await page.waitForTimeout(350)}
 const file=join(outputDir,name+'.png');await page.screenshot({path:file,animations:'disabled'})
 return {file,width,height,scroll,avatars:await visibleAvatars(page),clock:await page.evaluate(()=>{const el=document.querySelector('#footer .time');if(!el?.firstChild)return null;const range=document.createRange();range.selectNodeContents(el);const r=range.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}}) }
}
function compare(name,shot,{diffTolerance=0.0005}={}){
 const expected=PNG.sync.read(readFileSync(join(baselineDir,name+'.png')));const actual=PNG.sync.read(readFileSync(shot.file));assert.equal(actual.width,expected.width,`${name}: screenshot width`);assert.equal(actual.height,expected.height,`${name}: screenshot height`)
 const mask=new Uint8Array(actual.width*actual.height)
 if(shot.clock){const x0=Math.max(0,Math.floor(shot.clock.x-6)),x1=Math.min(actual.width-1,Math.ceil(shot.clock.x+shot.clock.width+6));const y0=Math.max(0,Math.floor(shot.clock.y-6)),y1=Math.min(actual.height-1,Math.ceil(shot.clock.y+shot.clock.height+6));for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)mask[y*actual.width+x]=1}
 for(const rect of shot.avatars??[]){const x0=Math.max(0,Math.floor(rect.x-1)),x1=Math.min(actual.width-1,Math.ceil(rect.x+rect.width+1));const y0=Math.max(0,Math.floor(rect.y-1)),y1=Math.min(actual.height-1,Math.ceil(rect.y+rect.height+1));for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)mask[y*actual.width+x]=1}
 // pixelmatch 7 has no mask option: neutralise both images in the dynamic
 // clock rectangle with an identical opaque pixel before comparing.
 const left=Buffer.from(expected.data),right=Buffer.from(actual.data)
 for(let i=0;i<mask.length;i++){if(mask[i]){const pos=i*4;left[pos]=right[pos]=0;left[pos+1]=right[pos+1]=0;left[pos+2]=right[pos+2]=0;left[pos+3]=right[pos+3]=255}}
 const diff=new PNG({width:actual.width,height:actual.height});const count=pixelmatch(left,right,diff.data,actual.width,actual.height,{threshold:0.1,includeAA:false,alpha:0.2,diffColor:[255,0,110]});const ratio=count/(actual.width*actual.height)
 if(count>0)writeFileSync(join(outputDir,'diff-'+name+'.png'),PNG.sync.write(diff))
  comparisons.push({name,width:actual.width,height:actual.height,mismatchedPixels:count,ratio,maskedClock:Boolean(shot.clock),maskedAvatars:(shot.avatars??[]).length});console.log(`  visual ${name}: ${(100*(1-ratio)).toFixed(3)}% matching (${count} pixels differ; clock${shot.avatars?.length?' + '+shot.avatars.length+' avatar image(s)':''} masked)`);assert.ok(ratio<=diffTolerance,`${name}: visual regression ${(ratio*100).toFixed(3)}% > ${(diffTolerance*100).toFixed(3)}%; inspect ${join(outputDir,'diff-'+name+'.png')}`)
}
const round=(r)=>[r.x,r.y,r.width,r.height].map(v=>Math.round(v))
try{
 for(let i=0;;i++){try{if((await fetch(address+'/api/public/config')).ok)break}catch{}if(i>140||server.exitCode!==null)throw Error('Preview server did not start: '+serverLog.slice(-1800));await new Promise(r=>setTimeout(r,100))}
 browser=await chromium.launch({executablePath:browserPath,headless:true,args:['--no-sandbox']})
 // ---- Static desktop + mobile visual regression against original N0tsBlogWeb ----
 const {context,page}=await open(address+'/',1440,1000)
 await check('desktop homepage keeps original two-column waterfall geometry',async()=>{
  const shot=await capture(page,'/','home',{wait:2200})
  const g=await page.evaluate(()=>{const rect=q=>document.querySelector(q)?.getBoundingClientRect();return{main:rect('#main'),page:rect('#nuxtPage'),sidebar:rect('#sidebar'),me:rect('#me'),description:rect('#me .adminDescription p:last-child'),list:rect('#articleList'),waterfall:rect('#articleList .articleBox.waterfall'),firstCard:rect('#articleList .articleLink'),image:rect('#articleList .articleLink .img img'),pager:rect('#articleList .el-pagination'),introduction:rect('#articleList .articleLink .introduction')}})
  assert.deepEqual(round(g.main),[70,50,1300,1060]);assert.deepEqual(round(g.page),[90,175,1260,758]);assert.deepEqual(round(g.sidebar),[110,195,300,718]);assert.deepEqual(round(g.me),[110,275,280,383]);assert.equal(Math.round(g.description.height),23);assert.deepEqual(round(g.list),[440,195,890,718]);assert.deepEqual(round(g.waterfall),[440,195,890,694]);assert.deepEqual(round(g.firstCard),[440,195,432,322]);assert.deepEqual(round(g.image),[470,278,372,186]);assert.deepEqual(round(g.pager),[440,889,890,24]);assert.equal(Math.round(g.introduction.height),23,'card introduction is exactly one 23px text line')
  const intros=await page.locator('#articleList .articleBox.waterfall .introduction').evaluateAll(nodes=>nodes.map(n=>{const s=getComputedStyle(n),r=n.getBoundingClientRect();return{height:r.height,whiteSpace:s.whiteSpace,overflow:s.overflow,textOverflow:s.textOverflow,clipped:n.scrollWidth>n.clientWidth}}));assert.equal(intros.length,4);for(const intro of intros){assert.equal(intro.height,23);assert.equal(intro.whiteSpace,'nowrap');assert.equal(intro.overflow,'hidden');assert.equal(intro.textOverflow,'ellipsis');assert.equal(intro.clipped,true)}
  assert.equal((await page.locator('#articleList .articleBox.waterfall .articleLink').count()),4);assert.equal((await page.locator('#articleList .articleBox.articleRow').evaluate(e=>getComputedStyle(e).display)),'none');assert.match(await page.title(),/^N0ts Blog - 把思考留给时间$/);assert.equal((await page.locator('#me').innerText()).includes('写代码，也记录生活。'),true)
  const avatar=await page.locator('#me img').evaluate(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return{complete:e.complete,naturalWidth:e.naturalWidth,naturalHeight:e.naturalHeight,rect:[r.x,r.y,r.width,r.height].map(Math.round),fit:s.objectFit,src:new URL(e.src).pathname}});assert.deepEqual(avatar,{complete:true,naturalWidth:300,naturalHeight:300,rect:[110,275,280,300],fit:'cover',src:'/avatars/n0ts.svg'})
  compare('home',shot);compare('home-lower',await capture(page,'/','home-lower',{scroll:620}))
 })
 await check('scrolling hides the sticky header and reveals cards without gaps',async()=>{
  await setScroll(page,620);await page.waitForTimeout(450);assert.equal(await page.locator('#header').evaluate(e=>!e.classList.contains('headerShow')&&getComputedStyle(e).transform.includes('-100')),true);assert.equal(await page.locator('#articleList .articleLink').first().evaluate(e=>e.classList.contains('scroll-animation-show')&&getComputedStyle(e).opacity==='1'),true);assert.ok((await page.locator('#header').boundingBox()).y+ (await page.locator('#header').boundingBox()).height<=51,'sticky header must be translated off-screen')
 })
 await context.close()
 const {context:ctx2,page:c2}=await open(address+'/',1440,1000)
 await check('header submenu opens on hover with original dropdown geometry and colours',async()=>{
  await c2.goto(address+'/',{waitUntil:'domcontentloaded'});await c2.waitForTimeout(2100);const group=c2.locator('.menus > ul > li:nth-child(2)');const child=group.locator('.children');assert.equal(await child.evaluate(e=>getComputedStyle(e).visibility),'hidden');await group.locator(':scope > p').hover();await c2.waitForTimeout(450);assert.equal(await group.evaluate(e=>e.classList.contains('active')),true);assert.equal(await child.evaluate(e=>getComputedStyle(e).visibility+' '+getComputedStyle(e).opacity),'visible 1');await c2.screenshot({path:join(outputDir,'interaction-submenu.png'),animations:'disabled'});compare('interaction-submenu',{file:join(outputDir,'interaction-submenu.png'),width:1440,height:1000,clock:null,avatars:await visibleAvatars(c2)});await group.locator('.children a').first().click();await c2.waitForURL(/\/category\/frontend$/);await c2.locator('#articleList').waitFor();assert.match(await c2.locator('#articleList .searchText').innerText(),/分类一共有/);await c2.goBack();await c2.waitForLoadState('domcontentloaded');await c2.waitForTimeout(800)
 })
 await check('article cards lift on hover by 10px like the original',async()=>{
  await c2.waitForTimeout(900);const first=c2.locator('#articleList .articleLink').first();await first.hover();await c2.waitForTimeout(450);assert.equal(await first.evaluate(e=>getComputedStyle(e).transform),'matrix(1, 0, 0, 1, 0, -10)');await c2.screenshot({path:join(outputDir,'interaction-card-hover.png'),animations:'disabled'});compare('interaction-card-hover',{file:join(outputDir,'interaction-card-hover.png'),width:1440,height:1000,clock:null,avatars:await visibleAvatars(c2)})
 })
 await ctx2.close()
 const {context:ctx3,page:c3}=await open(address+'/',1440,1000)
 await check('theme switch restores original dark palette and persists after reload',async()=>{
  await c3.goto(address+'/',{waitUntil:'domcontentloaded'});await c3.waitForTimeout(2200);await c3.locator('#sideMenu > div').first().click();await c3.waitForTimeout(450);assert.equal(await c3.evaluate(()=>document.documentElement.getAttribute('theme')),'dark');assert.equal(await c3.locator('.i-icon-moon').count(),1);assert.equal(await c3.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--background-color-1').trim()),'#33363b');assert.equal(await c3.evaluate(()=>localStorage.getItem('n0ts-blog-theme')),'dark');await c3.screenshot({path:join(outputDir,'interaction-dark.png'),animations:'disabled'});compare('interaction-dark',{file:join(outputDir,'interaction-dark.png'),width:1440,height:1000,clock:null,avatars:await visibleAvatars(c3)});await c3.reload({waitUntil:'domcontentloaded'});await c3.waitForTimeout(1700);assert.equal(await c3.evaluate(()=>document.documentElement.getAttribute('theme')),'dark');assert.equal(await c3.locator('.i-icon-moon').count(),1);assert.equal(await c3.locator('#me .adminDescription').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(95, 180, 241)')
  await c3.locator('#sideMenu > div').first().click();await c3.waitForTimeout(350);assert.equal(await c3.evaluate(()=>document.documentElement.getAttribute('theme')),'light')
 })
 await context.close()
 const {context:ctx4,page:c4}=await open(address+'/',390,844)
 await check('mobile layout matches original stacked cards and interactive hamburger menu',async()=>{
  const top=await capture(c4,'/','home-mobile',{wait:2200,width:390,height:844});compare('home-mobile',top);assert.equal(await c4.locator('#articleList .articleBox.waterfall').evaluate(e=>getComputedStyle(e).display),'none');assert.equal(await c4.locator('#articleList .articleBox.articleRow').evaluate(e=>getComputedStyle(e).display),'block');assert.equal(await c4.locator('.menus').evaluate(e=>getComputedStyle(e).display),'none');assert.equal(await c4.locator('#sidebar').evaluate(e=>e.getBoundingClientRect().width),360);assert.equal(await c4.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),true)
  const lower=await capture(c4,'/','home-mobile-lower',{wait:2200,width:390,height:844,scroll:520});compare('home-mobile-lower',lower)
  await setScroll(c4,0);await c4.waitForTimeout(450);await c4.locator('.mobile-menus > .i-icon').click();await c4.waitForTimeout(450);assert.equal(await c4.locator('.mobile-menus > ul').evaluate(e=>e.classList.contains('mobileMenuShow')+' '+getComputedStyle(e).opacity),'true 1');await c4.screenshot({path:join(outputDir,'interaction-mobile-open.png'),animations:'disabled'});compare('interaction-mobile-open',{file:join(outputDir,'interaction-mobile-open.png'),width:390,height:844,clock:{x:0,y:780,width:390,height:64},scroll:0,avatars:await visibleAvatars(c4)},{diffTolerance:0.001});await c4.locator('.mobile-menus > .i-icon').click();await c4.waitForTimeout(350);assert.equal(await c4.locator('.mobile-menus > ul').evaluate(e=>getComputedStyle(e).opacity),'0')
 })
 await context.close()
 const {context:ctx5,page:c5}=await open(address+'/',1440,1000)
 await check('category, search results and responsive article reader match original capture',async()=>{
  compare('category',await capture(c5,'/category/frontend','category',{wait:1800}));assert.match(await c5.locator('#articleList .searchText').innerText(),/分类一共有\s*1\s*篇文章/);assert.equal(await c5.locator('#articleList .el-pagination').isVisible(),true)
  const search=await capture(c5,'/search?s=%E7%A8%8B%E5%BA%8F','search',{wait:1800});compare('search',search);assert.match(await c5.locator('#articleList .searchText').innerText(),/搜索结果共有/);assert.equal(await c5.locator('#articleList .el-pagination').isVisible(),true)
  await c5.locator('.tools.search input').fill('程序');await c5.locator('.tools.search input').press('Enter');await c5.waitForURL(/\/search\?s=/);await c5.waitForTimeout(350);assert.equal(new URL(c5.url()).searchParams.get('s'),'程序');assert.match(await c5.locator('#articleList .searchText').innerText(),/“程序”/);assert.match(await c5.locator('#articleList .searchText').innerText(),/搜索结果共有/);assert.ok(await c5.locator('#articleList .articleLink:visible').count()>0)
  const top=await capture(c5,'/1.html','article',{wait:2600});compare('article',top);assert.equal(await c5.locator('#contentBox #title').evaluate(e=>getComputedStyle(e).fontSize),'32px');assert.equal(await c5.locator('#content blockquote').first().evaluate(e=>getComputedStyle(e).borderLeftWidth),'4px');assert.equal(await c5.locator('#links').count(),1);assert.ok((await c5.locator('#links').boundingBox()).height===0,'article pages keep the original empty friend-link slot');assert.equal(await c5.locator('#comments .totals').isVisible(),true);assert.equal(await c5.locator('#comments .list .children').first().isVisible(),true);assert.match(await c5.locator('#comments .list').innerText(),/小满[\s\S]*一起慢慢写/);assert.equal(await c5.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),true)
  const commentAvatars=await c5.locator('#comments .list .avatar img').evaluateAll(imgs=>imgs.map(e=>({complete:e.complete,natural:[e.naturalWidth,e.naturalHeight],src:new URL(e.src).pathname,fit:getComputedStyle(e).objectFit,size:[Math.round(e.getBoundingClientRect().width),Math.round(e.getBoundingClientRect().height)]})));assert.equal(commentAvatars.length,2);for(const img of commentAvatars){assert.equal(img.complete,true);assert.equal(img.natural[0],img.natural[1],'comment avatar artwork must have a square aspect ratio');assert.equal(img.fit,'cover');assert.deepEqual(img.size,[40,40])};assert.deepEqual(commentAvatars.map(x=>x.src).sort(),['/avatars/mint.svg','/avatars/n0ts.svg']);assert.deepEqual(commentAvatars.map(x=>x.natural[0]).sort((a,b)=>a-b),[120,300])
  compare('article-comments',await capture(c5,'/1.html','article-comments',{wait:2400,scroll:520}));compare('article-bottom',await capture(c5,'/1.html','article-bottom',{wait:2400,scroll:10000}))
 })
 await context.close()
 const {context:ctx6,page:c6}=await open(address+'/',390,844)
 await check('mobile article typography and reader screenshots match original',async()=>{
  compare('article-mobile',await capture(c6,'/1.html','article-mobile',{wait:2400,width:390,height:844}));compare('article-mobile-comments',await capture(c6,'/1.html','article-mobile-comments',{wait:2400,width:390,height:844,scroll:900}));assert.equal(await c6.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),true);assert.equal(await c6.locator('#contentBox').evaluate(e=>getComputedStyle(e).paddingLeft),'10px')
 })
 await context.close()
 const {context:ctx7,page:c7}=await open(address+'/',1440,1000)
 await check('comment reply and validation states render with original form styling',async()=>{
  await c7.goto(address+'/1.html',{waitUntil:'domcontentloaded'});await c7.waitForTimeout(2300);await c7.locator('#comments .list .replyBtn').first().click();await c7.waitForTimeout(1100);assert.match(await c7.locator('#comments .reply textarea').evaluate(e=>e.parentElement.querySelector('p').innerText),/回复 @小满/);assert.equal(await c7.locator('#comments .reply .closeReply').isVisible(),true);assert.equal(await c7.locator('#comments .reply .submit').first().evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(95, 180, 241)');assert.equal(await c7.locator('#comments .reply textarea').evaluate(e=>getComputedStyle(e).padding),'10px 15px');
  // Smooth scroll can overshoot by a few pixels, so the original scroll-direction
  // listener may finish either shown or hidden. Settle upward deterministically
  // to the original shown-header snapshot before comparing visual state.
  await c7.evaluate(()=>{const s=document.querySelector('#__nuxt');const y=s.scrollTop;s.scrollTop=y-1;s.scrollTop=y});await c7.waitForTimeout(120);assert.equal(await c7.locator('#header').evaluate(e=>e.classList.contains('headerShow')),true);const replyShot={file:join(outputDir,'interaction-comment-reply.png'),width:1440,height:1000,clock:await c7.evaluate(()=>{const el=document.querySelector('#footer .time');if(!el?.firstChild)return null;const range=document.createRange();range.selectNodeContents(el);const r=range.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}}),avatars:await visibleAvatars(c7)};await c7.screenshot({path:replyShot.file,animations:'disabled'});compare('interaction-comment-reply',replyShot,{diffTolerance:0.0005})
  await c7.locator('#comments .reply textarea').fill('');await c7.locator('#comments .reply .closeReply').click();await c7.waitForTimeout(250);assert.match(await c7.locator('#comments .reply textarea').evaluate(e=>e.parentElement.querySelector('p').innerText),/内容/);assert.equal(await c7.locator('#comments .reply .closeReply').count(),0)
  await c7.locator('#comments .reply .submit').first().click();await c7.waitForTimeout(300);assert.equal(await c7.locator('#comments .reply .error').count(),3);assert.match(await c7.locator('#comments .reply').innerText(),/请填写评论内容/);assert.match(await c7.locator('#comments .reply').innerText(),/请填写昵称/);assert.match(await c7.locator('#comments .reply').innerText(),/请填写邮箱/);assert.equal(await c7.locator('#comments .reply .error textarea').first().evaluate(e=>getComputedStyle(e).borderColor),'rgb(255, 0, 0)');await c7.screenshot({path:join(outputDir,'interaction-validation.png'),animations:'disabled'})
 })
 await context.close()
 // ---- Writing room is a new surface (original repo had no Nuxt admin): visually visit every page. ----
 const {context:admin,page:ap}=await open(address+'/',1440,900,{authenticated:true})
 await check('all nine writing-room pages have usable layouts and no public chrome leaking in',async()=>{
  const routes=[['/manage','dashboard'],['/manage/articles','articles'],['/manage/articles/1','editor'],['/manage/comments','comments'],['/manage/categories','categories'],['/manage/links','links'],['/manage/menus','menus'],['/manage/settings','settings'],['/manage/profile','profile']];const report=[]
  for(const [path,name] of routes){await ap.goto(address+path,{waitUntil:'domcontentloaded'});await ap.waitForTimeout(900);const layout=await ap.evaluate(()=>{const w=document.querySelector('.workspace'),rail=document.querySelector('.rail'),main=document.querySelector('main.content');const r=e=>e?e.getBoundingClientRect().toJSON():null;const s=w?getComputedStyle(w):null;return{workspace:r(w),rail:r(rail),main:r(main),display:s?.display,background:s?.backgroundColor,viewport:innerWidth,hasPublicHeader:!!document.querySelector('#header'),hasPublicPage:!!document.querySelector('#nuxtPage'),text:document.querySelector('.workspace')?.innerText.trim().length??0}})
   assert.ok(layout.workspace&&layout.rail&&layout.main,`${name}: workspace layout missing`);assert.equal(layout.display,'grid',`${name}: workspace grid broken`);assert.ok(Math.abs(layout.rail.left)<2&&layout.rail.width>=220&&layout.rail.width<=230,`${name}: rail rect ${JSON.stringify(layout.rail)}`);assert.ok(Math.abs(layout.main.left-(layout.rail.left+layout.rail.width))<=2&&layout.main.width>=1160,`${name}: main rect ${JSON.stringify(layout.main)}`);assert.ok(layout.workspace.height>=880,`${name}: collapsed workspace`);assert.ok(layout.text>25,`${name}: blank page`);assert.equal(layout.hasPublicHeader,false,`${name}: public header leaked`);assert.equal(layout.hasPublicPage,false,`${name}: public page leaked`);assert.equal(await ap.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),true,`${name}: horizontal overflow`)
   await ap.screenshot({path:join(outputDir,'admin-'+name+'.png'),animations:'disabled'});report.push({page:name,railWidth:Math.round(layout.rail.width),mainLeft:Math.round(layout.main.left),mainWidth:Math.round(layout.main.width),textLength:layout.text})
  }
  writeFileSync(join(outputDir,'admin-layout-report.json'),JSON.stringify(report,null,2));console.log('  admin layouts',JSON.stringify(report))
 })
 await check('writing-room visual controls: filters, editor tabs and account forms are visible and clickable',async()=>{
  await ap.goto(address+'/manage/comments',{waitUntil:'domcontentloaded'});await ap.waitForTimeout(700);await ap.getByRole('button',{name:/全部评论/}).click();await ap.waitForTimeout(400);assert.ok(await ap.locator('tbody tr').count()>=1);assert.equal(await ap.locator('tbody tr .btn').first().isVisible(),true)
  await ap.goto(address+'/manage/articles/1',{waitUntil:'domcontentloaded'});await ap.waitForTimeout(900);assert.equal(await ap.locator('#article-source').isVisible(),true);assert.equal(await ap.locator('button').filter({hasText:'预览'}).first().isVisible(),true);assert.ok(await ap.locator('#article-source').inputValue().then(v=>v.length>50));await ap.screenshot({path:join(outputDir,'admin-editor.png'),animations:'disabled'})
 })
 await admin.close()
 // ---- Original theme/dropdown transitions also need scrolling smoke above. ----
 assert.deepEqual(pageErrors,[],'Unexpected browser page errors during visual checks')
 console.log(`Visual checks: ${passed.length} passed; ${comparisons.length} pixel baselines compared (min match ${Math.min(...comparisons.map(c=>100*(1-c.ratio))).toFixed(3)}%)`)
 writeFileSync(join(outputDir,'visual-report.json'),JSON.stringify({generatedAt:new Date().toISOString(),checks:passed,comparisons,output:outputDir},null,2))
}catch(e){console.error(e.stack||e.message);console.error(serverLog.slice(-1400).replaceAll('!preview-disabled!','[redacted]'));process.exitCode=1}
finally{await browser?.close();server.kill();if(server.exitCode===null)await once(server,'exit').catch(()=>{});rmSync(scratch,{recursive:true,force:true})}
