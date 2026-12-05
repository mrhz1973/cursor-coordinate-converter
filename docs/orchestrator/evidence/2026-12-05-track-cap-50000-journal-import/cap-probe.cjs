'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),http=require('node:http'),crypto=require('node:crypto');
const root=__dirname,profile=fs.mkdtempSync(path.join(os.tmpdir(),'tmar-cap50000-qa-')),report={status:'INCOMPLETE',startedAt:new Date().toISOString(),scope:'actual experimental Build331 monolith with cap constant 50000, isolated Edge local profile, synthetic GPX only',exceptions:[],blockedSecondary:0};
let server,child,ws,seq=0;const pending=new Map(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
function call(method,params={},timeout=20000){return new Promise((resolve,reject)=>{const id=++seq,timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout '+method))},timeout);pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}))})}
async function ev(expression,timeout=20000){const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,timeout},timeout+5000);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
async function main(){
 const b=fs.readFileSync(path.join(root,'cap50000-experiment.html'));
 report.sha256=crypto.createHash('sha256').update(b).digest('hex');if(report.sha256!=='c6fa3033e5b453d10795996bdfa42b52cdb3bc201d6847c1c5cb438e2b3b11d1')throw Error('experiment hash mismatch');
 server=http.createServer((req,res)=>{if(req.url==='/gis'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; worker-src blob:; connect-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'"});res.end(b)}else{res.writeHead(404);res.end()}});
 await new Promise((r,j)=>{server.on('error',j);server.listen(0,'127.0.0.1',r)});
 const url='http://127.0.0.1:'+server.address().port+'/gis';
 child=cp.spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',['--headless=new','--user-data-dir='+profile,'--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--no-first-run','--no-default-browser-check','--disable-extensions','--disable-background-networking','--disable-component-update','--disable-sync','--disable-default-apps','--disable-features=MediaRouter','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1','about:blank'],{stdio:'ignore',windowsHide:true});
 let port;for(let i=0;i<120;i++){try{port=Number(fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/)[0]);if(port)break}catch{}await sleep(200)}if(!port)throw Error('DevTools unavailable');
 const page=(await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.type==='page'&&x.url==='about:blank');if(!page)throw Error('fresh page absent');
 ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}return}const p=m.params||{};
 if(m.method==='Fetch.requestPaused'){if(!p.request.url.startsWith('data:')&&!p.request.url.startsWith('blob:'))report.blockedSecondary++;const allowed=p.request.url.startsWith('data:')||p.request.url.startsWith('blob:');call(allowed?'Fetch.continueRequest':'Fetch.failRequest',allowed?{requestId:p.requestId}:{requestId:p.requestId,errorReason:'BlockedByClient'}).catch(()=>{})}
 if(m.method==='Runtime.consoleAPICalled'){const s=p.args?.[0]?.value;if(typeof s==='string'&&s.startsWith('CAP_PROBE '))console.log(s)}
 if(m.method==='Runtime.exceptionThrown')report.exceptions.push((p.exceptionDetails.exception?.description||p.exceptionDetails.text).slice(0,500))
 };
 await call('Page.enable');await call('Runtime.enable');await call('Network.enable');await call('Network.setCacheDisabled',{cacheDisabled:true});await call('Fetch.enable',{patterns:['Stylesheet','Image','Media','Font','Script','XHR','Fetch','Other'].map(resourceType=>({urlPattern:'*',resourceType,requestStage:'Request'}))});
 const nav=await call('Page.navigate',{url});if(nav.errorText)throw Error(nav.errorText);
 let ready=false;for(let i=0;i<100;i++){try{ready=await ev("document.readyState==='complete' && typeof state==='object' && typeof savedTrackAddFromPoints==='function' && typeof spatialGpxToFeatureCollection==='function' && !document.documentElement.classList.contains('gis-boot')",2000)}catch{}if(ready)break;await sleep(250)}if(!ready)throw Error('GIS fixture not ready');
 report.browser=await ev('navigator.userAgent');console.log('EXPERIMENT_READY');
 const src=fs.readFileSync(path.join(root,'cap-probe.browser.js'),'utf8');
 report.result=await ev('('+src+'\n)()',180000);
 report.status='MEASURED';}
main().catch(e=>report.error=String(e.stack||e).slice(0,1000)).finally(async()=>{report.finishedAt=new Date().toISOString();fs.writeFileSync(path.join(root,'CAP-PROBE-RESULTS.json'),JSON.stringify(report,null,2));console.log('CAP_RESULT '+JSON.stringify(report));try{if(ws&&ws.readyState===1){await call('Browser.close',{},2000).catch(()=>{});ws.close()}}catch{}if(child&&child.exitCode===null){try{child.kill()}catch{}}if(server)server.close();for(let i=0;i<8;i++){try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:1});break}catch{await sleep(250)}}process.exit(report.status==='MEASURED'?0:2)});
