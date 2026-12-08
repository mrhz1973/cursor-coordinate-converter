'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http'),zlib=require('node:zlib'),crypto=require('node:crypto'),cp=require('node:child_process'),{performance}=require('node:perf_hooks');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const bytes=fs.readFileSync(path.join(__dirname,'runtime.html')),expected='40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960';
if(sha(bytes)!==expected)throw Error('runtime SHA mismatch');
const gzip=zlib.gzipSync(bytes,{level:6}),hits=[],results=[],sleep=ms=>new Promise(r=>setTimeout(r,ms));
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1');if(u.pathname!=='/gis'||!['nostore','etag'].includes(u.searchParams.get('mode'))){res.writeHead(404);res.end();return;}
 const mode=u.searchParams.get('mode'),compressed=/\bgzip\b/.test(req.headers['accept-encoding']||''),body=compressed?gzip:bytes;
 const tag='"'+sha(body)+'"',conditional=req.headers['if-none-match']===tag;
 const headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':mode==='etag'?'private, no-cache, max-age=0, must-revalidate':'no-store','Vary':'Accept-Encoding','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; worker-src blob:; connect-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'"};
 if(mode==='etag')headers.ETag=tag;
 const status=mode==='etag'&&conditional?304:200;
 if(status===200){headers['Content-Length']=body.length;if(compressed)headers['Content-Encoding']='gzip';}
 hits.push({mode,status,bytes:status===200?body.length:0,conditional,compressed});
 res.writeHead(status,headers);res.end(status===200?body:undefined);
});
const fixture=`(()=>{window.__qaGpsCalls=0;Object.defineProperty(navigator,'geolocation',{configurable:true,value:{watchPosition(){window.__qaGpsCalls++;return 1},clearWatch(){},getCurrentPosition(){window.__qaGpsCalls++}}});window.__qaCompassCalls=0;function Mock(){}Mock.requestPermission=()=>{window.__qaCompassCalls++;return Promise.resolve('denied')};Object.defineProperty(window,'DeviceOrientationEvent',{configurable:true,value:Mock});})();`;
async function run(mode){
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'tmar-gis-cache-profile-'));
 const child=cp.spawn('/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',['--headless=new','--user-data-dir='+profile,'--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--no-first-run','--no-default-browser-check','--disable-extensions','--disable-background-networking','--disable-component-update','--disable-sync','--disable-default-apps','--disable-features=MediaRouter','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1','--window-size=1440,900','about:blank'],{stdio:'ignore'});
 let ws,seq=0;const pending=new Map();
 function call(method,params={},timeout=10000){return new Promise((resolve,reject)=>{const id=++seq,t=setTimeout(()=>{pending.delete(id);reject(Error(method+' timeout'))},timeout);pending.set(id,{resolve,reject,t});ws.send(JSON.stringify({id,method,params}));});}
 async function ev(expression){const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,timeout:3000},5000);if(r.exceptionDetails)throw Error('eval exception');return r.result.value;}
 try{
  let port;for(let i=0;i<100&&!port;i++){try{port=Number(fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/)[0]);}catch{}if(!port)await sleep(100);}
  if(!port)throw Error('no browser debug endpoint');
  const page=(await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.type==='page'&&x.url==='about:blank');if(!page)throw Error('no initial page');
  ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.t);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}}};
  await call('Page.enable');await call('Runtime.enable');await call('Network.enable');await call('Network.setCacheDisabled',{cacheDisabled:false});await call('Network.setBypassServiceWorker',{bypass:true});
  await call('Page.addScriptToEvaluateOnNewDocument',{source:fixture});
  const url='http://127.0.0.1:'+server.address().port+'/gis?mode='+mode;
  for(let pass=1;pass<=2;pass++){
   const t0=performance.now(),startHits=hits.length;const nav=await call('Page.navigate',{url});if(nav.errorText)throw Error(nav.errorText);
   let state=null;
   for(let i=0;i<300;i++){try{state=await ev("({url:location.href,ready:document.readyState,build:typeof APP_BUILD_NUM==='undefined'?null:APP_BUILD_NUM,boot:document.body?.classList.contains('gis-boot')||document.documentElement.classList.contains('gis-boot'),archive:document.getElementById('gpsArchiveImport')?.disabled,gps:window.__qaGpsCalls,compass:window.__qaCompassCalls})");if(state.url===url&&state.ready==='complete'&&state.build===337&&!state.boot&&state.archive===false)break;}catch{}await sleep(75);}
   if(!state||state.url!==url||state.build!==337||state.ready!=='complete'||state.boot||state.archive!==false||state.gps!==0||state.compass!==0)throw Error('readiness/OPSEC '+JSON.stringify(state));
   const readyMs=performance.now()-t0;
   const timings=await ev("(()=>{const n=performance.getEntriesByType('navigation')[0];return n?{responseStart:n.responseStart,responseEnd:n.responseEnd,domInteractive:n.domInteractive,domContentLoadedEventEnd:n.domContentLoadedEventEnd,loadEventEnd:n.loadEventEnd,transferSize:n.transferSize,encodedBodySize:n.encodedBodySize,decodedBodySize:n.decodedBodySize,responseStatus:n.responseStatus}:null})()");
   const hit=hits.slice(startHits);results.push({mode,pass,readyMs:Math.round(readyMs),timings,requests:hit,state});
   console.log('BENCH '+JSON.stringify(results.at(-1)));
   if(pass===1){await call('Page.navigate',{url:'about:blank'});for(let i=0;i<50;i++){try{if(await ev("location.href==='about:blank'&&document.readyState==='complete'"))break;}catch{}await sleep(50);}}
  }
 }finally{try{if(ws?.readyState===1)await call('Browser.close',{},2000);}catch{}try{ws?.close()}catch{}if(child.exitCode===null)child.kill();for(let i=0;i<5;i++){try{fs.rmSync(profile,{recursive:true,force:true});break}catch{await sleep(200);}}}
}
(async()=>{let status='INCOMPLETE',error=null;try{await new Promise(r=>server.listen(0,'127.0.0.1',r));for(const mode of ['nostore','etag'])await run(mode);const seq=hits.map(h=>[h.mode,h.status]);if(JSON.stringify(seq)!==JSON.stringify([['nostore',200],['nostore',200],['etag',200],['etag',304]]))throw Error('unexpected cache sequence '+JSON.stringify(seq));status='PASS';}catch(e){error=String(e.stack||e).slice(0,1000)}finally{const report={status,error,scope:'Loopback synthetic HTTP cache benchmark; actual Build337 pinned HTML; no external providers; no production change',sha256:expected,htmlBytes:bytes.length,gzipBytes:gzip.length,hits,results};fs.writeFileSync(path.join(__dirname,'RESULTS.json'),JSON.stringify(report,null,2));console.log('SUMMARY '+JSON.stringify({status,error,hits,readyMs:results.map(r=>({mode:r.mode,pass:r.pass,readyMs:r.readyMs,responseEnd:r.timings?.responseEnd}))}));server.close(()=>process.exit(status==='PASS'?0:2));}})();
