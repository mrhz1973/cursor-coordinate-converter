'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),http=require('node:http'),crypto=require('node:crypto');
const root=__dirname,profile=fs.mkdtempSync(path.join(os.tmpdir(),'tmar-gps-integrated-qa-')),report={status:'INCOMPLETE',startedAt:new Date().toISOString(),scope:'Build337 direct HTTPS LIVE; Build336 finalization cases with build marker updated, isolated Windows Edge, synthetic GPS',tests:[],exceptions:[],consoleErrors:[],blockedSecondary:0,interceptErrors:[]};
let server,child,ws,seq=0,documentCapture=null;const pending=new Map(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
function call(method,params={},timeout=20000){return new Promise((resolve,reject)=>{const id=++seq,timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout '+method))},timeout);pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}))})}
async function ev(expression,timeout=30000){const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true,timeout},timeout+5000);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
const fixture=String.raw`(()=>{
 let next=0,watches=0,gets=0,last=null;const active=new Map();
 Object.defineProperty(navigator,'geolocation',{configurable:true,value:{watchPosition(ok,fail,opts){const id=++next;watches++;last=ok;active.set(id,{ok,fail,opts});return id},clearWatch(id){active.delete(id)},getCurrentPosition(ok,fail){gets++;if(fail)fail({code:2})}}});
 window.__tmarFakeGps={get active(){return active.size},get watches(){return watches},get gets(){return gets},emit(p){for(const a of active.values())a.ok(p)},late(p){if(last)last(p)},deny(){for(const a of active.values())a.fail({code:1})}};
 window.confirm=()=>true;
 window.__qaCompassRequests=0;
 function MockDeviceOrientationEvent(){}
 MockDeviceOrientationEvent.requestPermission=()=>{window.__qaCompassRequests++;return Promise.resolve('granted')};
 Object.defineProperty(window,'DeviceOrientationEvent',{configurable:true,value:MockDeviceOrientationEvent});
})();`;
async function main(){
 const b=fs.readFileSync(path.join(root,'gps-integration-local.html')),receipt=JSON.parse(fs.readFileSync(path.join(root,'BUILD-RECEIPT.json'),'utf8'));
 report.sha256=crypto.createHash('sha256').update(b).digest('hex');if(report.sha256!==receipt.experimentSha256)throw Error('candidate SHA mismatch');
 const source=fs.readFileSync(path.join(root,'finish-tests.js'),'utf8');report.testSha256=crypto.createHash('sha256').update(source).digest('hex');
 const url='https://ionos-n8n-new.tailc01234.ts.net/gis?v=40e2c85f';report.url=url;
 child=cp.spawn("C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",['--headless=new','--user-data-dir='+profile,'--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--no-first-run','--no-default-browser-check','--disable-extensions','--disable-background-networking','--disable-component-update','--disable-sync','--disable-default-apps','--disable-features=MediaRouter','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1, EXCLUDE ionos-n8n-new.tailc01234.ts.net','--window-size=1440,900','about:blank'],{stdio:'ignore',windowsHide:true});
 let port;for(let i=0;i<120;i++){try{port=Number(fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/)[0]);if(port)break}catch{}await sleep(200)}if(!port)throw Error('DevTools unavailable');
 const page=(await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.type==='page'&&x.url==='about:blank');if(!page)throw Error('fresh page absent');
 ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}return}const p=m.params||{};
 if(m.method==='Fetch.requestPaused'){const allowed=/^(data:|blob:)/.test(p.request.url);if(!allowed)report.blockedSecondary++;call(allowed?'Fetch.continueRequest':'Fetch.failRequest',allowed?{requestId:p.requestId}:{requestId:p.requestId,errorReason:'BlockedByClient'}).catch(e=>report.interceptErrors.push(String(e).slice(0,180)))}
 if(m.method==='Network.responseReceived'&&p.type==='Document'&&p.response.url===url){
  report.documentRequestId=p.requestId;report.httpStatus=p.response.status;report.docEncoding=Object.entries(p.response.headers||{}).find(([k])=>k.toLowerCase()==='content-encoding')?.[1]||'identity';report.documentFinished=false;report.documentFailed=null;report.decodedBytes=0;
  const capture={requestId:p.requestId,buffered:null,chunks:[],error:null,pending:true};documentCapture=capture;
  call('Network.streamResourceContent',{requestId:p.requestId},10000).then(r=>{capture.buffered=Buffer.from(r.bufferedData||'','base64');}).catch(e=>{capture.error=String(e)}).finally(()=>{capture.pending=false});
  console.log('DOCUMENT_HTTP '+report.httpStatus+' ENCODING '+report.docEncoding);
 }
 if(m.method==='Network.dataReceived'&&p.requestId===report.documentRequestId){
  report.decodedBytes=(report.decodedBytes||0)+p.dataLength;
  if(p.data&&documentCapture?.requestId===p.requestId)documentCapture.chunks.push(Buffer.from(p.data,'base64'));
 }
 if(m.method==='Network.loadingFinished'&&p.requestId===report.documentRequestId)report.documentFinished=true;
 if(m.method==='Network.loadingFailed'&&p.requestId===report.documentRequestId)report.documentFailed=p.errorText;
 if(m.method==='Runtime.consoleAPICalled'){const s=p.args?.[0]?.value;if(typeof s==='string'&&s.startsWith('TEST_PASS ')){const name=s.slice(10);report.tests.push({name,pass:true});console.log(s)}else if(p.type==='error')report.consoleErrors.push((p.args||[]).map(a=>a.value??a.description??'').join(' ').slice(0,300))}
 if(m.method==='Runtime.exceptionThrown')report.exceptions.push((p.exceptionDetails.exception?.description||p.exceptionDetails.text).slice(0,500))};
 await call('Page.enable');await call('Runtime.enable');await call('Network.enable',{maxTotalBufferSize:134217728,maxResourceBufferSize:67108864});await call('Network.setCacheDisabled',{cacheDisabled:true});await call('Network.setBypassServiceWorker',{bypass:true});
 await call('Fetch.enable',{patterns:['Stylesheet','Image','Media','Font','Script','XHR','Fetch','Other'].map(resourceType=>({urlPattern:'*',resourceType,requestStage:'Request'}))});
 await call('Page.addScriptToEvaluateOnNewDocument',{source:fixture});
 const nav=await call('Page.navigate',{url});if(nav.errorText)throw Error(nav.errorText);
 async function ready(){
  let start=Date.now(),lastLog=0;
  while(Date.now()-start<120000&&!report.documentFailed){
   try{
    const r=await ev("({ready:document.readyState,build:typeof APP_BUILD_NUM==='undefined'?null:APP_BUILD_NUM,boot:document.documentElement.classList.contains('gis-boot')||document.body?.classList.contains('gis-boot'),gps:typeof tmarGpsIntegration,archive:document.getElementById('gpsArchiveImport')?.disabled})",2000);
    report.readiness=r;
    if(Date.now()-lastLog>=8000){console.log('READINESS '+JSON.stringify({bytes:report.decodedBytes,dom:r}));lastLog=Date.now()}
    if(r.ready==='complete'&&r.build===337&&!r.boot&&r.gps==='object'&&r.archive===false&&report.documentFinished)break;
   }catch(e){report.lastReadinessError=String(e).slice(0,200)}
   await sleep(400);
  }
  if(report.documentFailed||!report.documentFinished||report.httpStatus!==200||report.readiness?.build!==337||report.readiness?.ready!=='complete')throw Error('Direct LIVE transfer/readiness incomplete '+JSON.stringify({bytes:report.decodedBytes,error:report.documentFailed,dom:report.readiness}));
  const c=documentCapture;
  for(let i=0;i<60&&c?.pending;i++)await sleep(250);
  if(!c||c.requestId!==report.documentRequestId||c.pending||c.error||!c.buffered)throw Error('LIVE stream capture incomplete '+JSON.stringify({error:c?.error,pending:c?.pending}));
  const bytes=Buffer.concat([c.buffered,...c.chunks]),bodySha=crypto.createHash('sha256').update(bytes).digest('hex');
  report.liveCapture={sha256:bodySha,bytes:bytes.length};
  if(bodySha!==report.sha256||bytes.length!==b.length)throw Error('LIVE stream SHA/length mismatch '+JSON.stringify(report.liveCapture));
  (report.verifiedDocuments||(report.verifiedDocuments=[])).push({sha256:bodySha,bytes:bytes.length});
  console.log('LIVE_STREAM_SHA_PASS '+bytes.length);

 }
 await ready();report.browser=await ev('navigator.userAgent');console.log('INTEGRATED_READY');
 await ev(source+'\ntrue',10000);
 const r=await ev('runIntegrationTests()',240000);report.tests=r.tests;report.points=r.points;
 report.documentFinished=false;report.documentFailed=null;report.documentRequestId=null;report.liveCapture=null;documentCapture=null;await call('Page.reload',{ignoreCache:true});await ready();await ev(source+'\ntrue',10000);
 report.tests.push(await ev('checkIntegrationReload('+JSON.stringify(r.expected)+')',120000));
 for(const [width,height] of [[390,844],[320,640],[844,390]]){
   await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});
   await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
   await sleep(500);
   const m=await ev('checkBuildLabelViewport()',10000);report.tests.push(m);console.log('TEST_PASS '+m.name);
 }
 report.passed=report.tests.filter(t=>t.pass).length;report.total=report.tests.length;
 report.status=report.passed===8&&report.total===8&&!report.exceptions.length&&!report.consoleErrors.length&&!report.interceptErrors.length&&report.verifiedDocuments?.length===2?'PASS':'FAIL';
}
main().catch(e=>{report.error=String(e.stack||e).slice(0,2000);report.passed=report.tests.filter(t=>t.pass).length;report.total=report.tests.length}).finally(async()=>{report.finishedAt=new Date().toISOString();fs.writeFileSync(path.join(root,'LIVE337-FINISH-R2-RESULTS.json'),JSON.stringify(report,null,2));console.log('RESULT '+JSON.stringify(report));try{if(ws&&ws.readyState===1){await call('Browser.close',{},2000).catch(()=>{});ws.close()}}catch{}if(child&&child.exitCode===null)try{child.kill()}catch{}if(server)server.close();for(let i=0;i<8;i++){try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:1});break}catch{await sleep(250)}}process.exit(report.status==='PASS'?0:2)});
