// Local performance measurement. Refuse to touch live databases or occupied ports.
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { once } from 'node:events'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const scratch=mkdtempSync(join(tmpdir(),'n0ts-perf-'))
const port=await new Promise((ok,no)=>{const s=createServer();s.once('error',no);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>ok(p))})})
const binary=process.execPath,server=join(root,'.output/server/index.mjs'),results={runtime:process.version,requests:400,concurrency:20,coldStartupMs:null,latencyMs:{},memoryMb:{},http:{},sampleMemories:[]}
const proc=spawn(binary,[server],{cwd:root,env:{...process.env,PORT:String(port),HOST:'127.0.0.1',NITRO_PRESET:'preview-fixture',NUXT_BACKUP_SECRET:'test-only-perf-backup-secret-32-bytes',NODE_ENV:'production',NODE_EXTRA_CA_CERTS:'',NODE_OPTIONS:'',NODE_NO_WARNINGS:'1',NUXT_DATABASE_PATH:join(scratch,'perf.sqlite'),NUXT_SITE_URL:`http://127.0.0.1:${port}`},stdio:['ignore','pipe','pipe']})
let log='';proc.stdout.on('data',x=>log+=x.toString());proc.stderr.on('data',x=>log+=x.toString())
const base=`http://127.0.0.1:${port}`,origin={origin:base,pragma:'no-cache'}
async function request(path,opts={}){const start=performance.now();const response=await fetch(base+path,{redirect:'manual',...opts});const body=await response.text();return {status:response.status,body,length:Buffer.byteLength(body),ms:performance.now()-start,headers:response.headers}}
let cookie=''
async function login(){const x=await request('/api/auth/login',{method:'POST',headers:{...origin,'content-type':'application/json'},body:JSON.stringify({account:'owner',password:'!preview-disabled!'})});if(x.status!==200)throw new Error('Local test owner unavailable '+x.status);cookie=x.headers.get('set-cookie').split(';')[0];const csrf=JSON.parse(x.body).data.csrf;return {cookie,csrf}}
function mem(){const s=process.memoryUsage();return {rss:s.rss,heapUsed:s.heapUsed,heapTotal:s.heapTotal,external:s.external,arrayBuffers:s.arrayBuffers}}
try{
 for(let i=0;i<120;i++){try{const r=await request('/api/public/config');if(r.status===200&&!r.body.includes('smtpPassword')&&JSON.parse(r.body).code===200)break}catch{}if(proc.exitCode!==null)throw new Error(log.slice(-1500));await new Promise(r=>setTimeout(r,50));if(i===119)throw new Error('Server did not start')}
 const auth=await login();const checkSession=await request('/api/auth/session',{headers:{cookie:auth.cookie}});if(checkSession.status!==200||JSON.parse(checkSession.body).data?.user?.role!==1)throw new Error('Local sample login not established')
 const scenarios={publicHome:{path:'/',opts:{headers:origin},check:'articleLink'},article:{path:'/2.html',opts:{headers:origin},check:'ld+json'},articleViews:{path:'/api/public/articles/2',opts:{headers:origin},check:'"hasPassword":false'},articleCommentsCacheControl:{path:'/api/public/comments?articleId=2&pageIndex=1&pageSize=30',opts:{headers:origin},check:'"rows":['},search:{path:'/api/public/articles?title=Nuxt',opts:{headers:origin},check:'Nuxt'}}
 results.http=Object.fromEntries(await Promise.all(Object.entries(scenarios).map(async ([title,{path,opts,check}])=>{const r=await request(path,opts);return [title,{status:r.status,responseBytes:r.length,containsExpectedHtml:r.body.includes(check),cacheControl:r.headers.get('cache-control'),encoding:r.headers.get('content-encoding')}]})))
 const bench=async(name,fn,count=results.requests)=>{const samples=await Promise.all(Array.from({length:results.concurrency},async()=>{const list=[];for(let i=0;i<Math.ceil(count/results.concurrency);i++){const start=performance.now();const r=await fn(i);list.push({ms:performance.now()-start,status:r.status,length:r.length})}return list}));const data=samples.flat().sort((a,b)=>a.ms-b.ms);const p=q=>Math.round(data[Math.min(data.length-1,Math.floor(q*data.length))].ms*1000)/1000;results.latencyMs[name]={requests:data.length,failed:data.filter(x=>x.status!==200).length,p50:p(.5),p95:p(.95),p99:p(.99),max:Math.round(data.at(-1).ms*1000)/1000};results.memoryMb[name]=Math.round(mem().rss/1048576*10)/10;results.sampleMemories.push({label:name,...mem()})}
 await bench('homeAndArchiveSSR',i=>request(i%4?'/':'/archive'),60)
 await bench('configPublic',i=>request('/api/public/config',{headers:origin}))
 await bench('articlePublic',i=>request('/api/public/articles/2',{headers:origin}))
 await bench('listPublic',i=>request('/api/public/articles?pageSize=2',{headers:origin}))
 await bench('manageMemory',()=>request('/api/manage/metrics',{headers:{...origin,cookie:auth.cookie}}),80)
 results.dbWrites={kind:'Single-process WAL SQLite, prepared statements; writings checkpoint not for production traffic',artifact:'perf.sqlite (discarded after measurement)'}
 const snapshot=await request('/api/manage/backup',{headers:{...origin,cookie:auth.cookie,'x-blog-csrf':auth.csrf}});if(snapshot.status!==200)throw new Error('Local backup snapshot unavailable '+snapshot.status+' '+snapshot.body.slice(0,200));results.http.backup={status:snapshot.status,encryptedBytes:snapshot.body.length,noPlaintext:!snapshot.body.includes('一篇文章，两种读者')}
 results.note='Local loopback with NODE_ENV=production and synthetic fixture data. Keep-alive enabled by Node fetch; no TLS or remote network latency. The mixed homeAndArchiveSSR sample is not a pure homepage benchmark; RSS is sampled live, not a fixed bound.'
 writeFileSync(join(root,'perf-results.json'),JSON.stringify(results,null,2))
 console.log(JSON.stringify(results,null,2))
}catch(e){console.error(e.message);console.error(log.slice(-1500));process.exitCode=1}
finally{proc.kill();await once(proc,'exit').catch(()=>{});rmSync(scratch,{recursive:true,force:true})}
