const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),http=require('node:http'),crypto=require('node:crypto');
const b=fs.readFileSync('gps-integration-local.html'),sha=crypto.createHash('sha256').update(b).digest('hex');
if(sha!=='40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960')throw Error('candidate hash');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'tmar-gis-gecko-')),report={sha,status:'INCOMPLETE',tests:[],engine:'Firefox macOS BiDi',scope:'Build337 direct HTTPS finalization, isolated Firefox BiDi, synthetic GPS, scoped response collector'};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let browser,server,ws,seq=0,ctx=null,docId=null,completed=null,docError=null;const url='https://ionos-n8n-new.tailc01234.ts.net/gis?v=40e2c85f';report.url=url;report.blockedSecondary=0;report.interceptErrors=[];report.verifiedDocuments=[];const denials=new Map(),unexpected=[];let allowedDocuments=2;const pending=new Map();
function check(v,m){if(!v)throw Error(m)}
function test(n,v){check(v,n);report.tests.push(n);console.log('PASS '+n)}
async function until(f,t=25000){const end=Date.now()+t;while(Date.now()<end){try{const r=await f();if(r)return r}catch{}await sleep(125)}throw Error('timeout')}
function call(method,params={},timeout=20000){return new Promise((res,rej)=>{let id=++seq;const t=setTimeout(()=>{pending.delete(id);rej(Error(method+' timeout'))},timeout);pending.set(id,{res,rej,t});ws.send(JSON.stringify({id,method,params}))})}
async function main(){
 fs.writeFileSync(path.join(profile,'user.js'),'user_pref("network.proxy.type",1);\nuser_pref("network.proxy.http","127.0.0.1");\nuser_pref("network.proxy.http_port",9);\nuser_pref("network.proxy.ssl","127.0.0.1");\nuser_pref("network.proxy.ssl_port",9);\nuser_pref("network.proxy.no_proxies_on","localhost,127.0.0.1,ionos-n8n-new.tailc01234.ts.net");\n');
 browser=cp.spawn('/Applications/Firefox.app/Contents/MacOS/firefox',['--headless','--no-remote','--profile',profile,'--remote-debugging-port','0','about:blank'],{stdio:['ignore','pipe','pipe']});
 let log='';browser.stdout.on('data',d=>log+=d);browser.stderr.on('data',d=>log+=d);
 const endpoint=await until(()=>log.match(/WebDriver BiDi listening on (ws:\/\/127\.0\.0\.1:\d+)/)?.[1],20000);
 ws=new WebSocket(endpoint+'/session');await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(!p)return;clearTimeout(p.t);pending.delete(m.id);m.type==='error'?p.rej(Error(m.error+' '+m.message)):p.res(m.result);return}
 const p=m.params||{};const id=p.request?.request,u=p.request?.url||'';
 const net=/^(https?|wss?):/i.test(u);
 if(!net||p.context!==ctx)return;
 if(m.method==='network.beforeRequestSent'){
  const top=u===url&&p.navigation!==null&&p.navigation!==undefined&&p.request.method==='GET'&&!docId&&allowedDocuments>0;
  if(!p.isBlocked){unexpected.push('unblocked network request');return}
  if(top){docId=id;allowedDocuments--;console.log('DOCUMENT_REQUEST');call('network.continueRequest',{request:id}).catch(e=>report.interceptErrors.push(String(e).slice(0,160)));return}
  if(denials.has(id)){unexpected.push('duplicate intercepted request');return}
  const d={ack:false,cancelled:false,response:false,error:null};denials.set(id,d);report.blockedSecondary++;
  call('network.failRequest',{request:id}).then(()=>d.ack=true).catch(e=>d.error=String(e).slice(0,160));
 }
 if(m.method==='network.responseStarted'||m.method==='network.responseCompleted'){
  if(id===docId){if(m.method==='network.responseCompleted'){completed=p.response;console.log('DOCUMENT_RESPONSE '+p.response.status+' bytes='+p.response.bytesReceived)}}
  else{const d=denials.get(id);if(d)d.response=true;unexpected.push('secondary HTTP response')}
 }
 if(m.method==='network.fetchError'){
  if(id===docId){docError=p.errorText;console.log('DOCUMENT_ERROR '+docError)}
  else if(denials.has(id))denials.get(id).cancelled=true;
 }
};
 await call('session.new',{capabilities:{alwaysMatch:{acceptInsecureCerts:false}}});
 ctx=(await call('browsingContext.getTree',{})).contexts[0].context;
 await call('script.addPreloadScript',{functionDeclaration:"()=>{\n let next=0,watches=0,gets=0,last=null;const active=new Map();\n Object.defineProperty(navigator,'geolocation',{configurable:true,value:{watchPosition(ok,fail,opts){const id=++next;watches++;last=ok;active.set(id,{ok,fail,opts});return id},clearWatch(id){active.delete(id)},getCurrentPosition(ok,fail){gets++;if(fail)fail({code:2})}}});\n window.__tmarFakeGps={get active(){return active.size},get watches(){return watches},get gets(){return gets},emit(p){for(const a of active.values())a.ok(p)},late(p){if(last)last(p)},deny(){for(const a of active.values())a.fail({code:1})}};\n window.confirm=()=>true;\n window.__qaErrors=[];window.addEventListener(\"error\",e=>__qaErrors.push(String(e.message)));window.addEventListener(\"unhandledrejection\",e=>__qaErrors.push(String(e.reason)));window.__qaCompassRequests=0;\n function MockDeviceOrientationEvent(){}\n MockDeviceOrientationEvent.requestPermission=()=>{window.__qaCompassRequests++;return Promise.resolve('granted')};\n Object.defineProperty(window,'DeviceOrientationEvent',{configurable:true,value:MockDeviceOrientationEvent});\n}"});
 await call('session.subscribe',{events:['network.beforeRequestSent','network.responseStarted','network.responseCompleted','network.fetchError'],contexts:[ctx]});
 const collector=(await call('network.addDataCollector',{dataTypes:['response'],maxEncodedDataSize:33554432,contexts:[ctx]})).collector;
 await call('network.addIntercept',{phases:['beforeRequestSent'],contexts:[ctx],urlPatterns:['http','https','ws','wss'].map(protocol=>({type:'pattern',protocol}))});
 await call('network.setCacheBehavior',{cacheBehavior:'bypass',contexts:[ctx]});
 console.log('DIRECT_FIREFOX_READY');
 async function verifyDocument(){
  if(docError)throw Error('document transport '+docError);
  await until(()=>completed||docError,15000);
  if(docError||!completed||completed.status!==200)throw Error('document response incomplete '+(docError||completed?.status));
  const capture=await call('network.getData',{dataType:'response',collector,request:docId,disown:true},45000);
  const bytes=Buffer.from(capture.bytes.value,capture.bytes.type==='base64'?'base64':'utf8');
  const receipt={sha256:crypto.createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,httpStatus:completed.status};
  check(receipt.sha256===sha&&bytes.length===b.length,'document SHA/length mismatch');
  report.verifiedDocuments.push(receipt);console.log('LIVE_FIREFOX_SHA_PASS '+bytes.length);
 }
 await call('browsingContext.navigate',{context:ctx,url,wait:'complete'},100000);
 await verifyDocument();
 async function ev(expression){const r=await call('script.evaluate',{expression,target:{context:ctx},awaitPromise:true,resultOwnership:'none'});if(r.type!=='success')throw Error(r.exceptionDetails?.text||'evaluate');return r.result.value}
 await until(()=>ev("document.readyState==='complete'&&typeof APP_BUILD_NUM!=='undefined'&&APP_BUILD_NUM===337&&!document.body.classList.contains('gis-boot')&&document.getElementById('gpsArchiveImport')&&!document.getElementById('gpsArchiveImport').disabled"));
 const source=fs.readFileSync('finish-tests.js','utf8');report.testSha256=crypto.createHash('sha256').update(source).digest('hex');
 if(report.testSha256!=='2c0ec8e5d80cc25899504c8409bf49f9ba7986a86603fb106ef7da4abae3aca6')throw Error('test source mismatch');
 await call('browsingContext.setViewport',{context:ctx,viewport:{width:1440,height:900}});
 await sleep(250);await ev(source+'\ntrue');
 const initial=JSON.parse(await ev('runIntegrationTests().then(JSON.stringify)'));
 for(const t of initial.tests)test(t.name,t.pass);
 report.points=initial.points;
 docId=null;completed=null;docError=null;
 await call('browsingContext.reload',{context:ctx,ignoreCache:true,wait:'complete'},100000);
 await verifyDocument();
 await until(()=>ev("document.readyState==='complete'&&typeof APP_BUILD_NUM!=='undefined'&&APP_BUILD_NUM===337&&!document.body.classList.contains('gis-boot')&&document.getElementById('gpsArchiveImport')&&!document.getElementById('gpsArchiveImport').disabled"));
 await ev(source+'\ntrue');
 const t=JSON.parse(await ev('checkIntegrationReload('+JSON.stringify(initial.expected)+').then(JSON.stringify)'));test(t.name,t.pass);
 for(const [width,height] of [[390,844],[320,640],[844,390]]){
  await call('browsingContext.setViewport',{context:ctx,viewport:{width,height}});await sleep(500);
  const r=JSON.parse(await ev('JSON.stringify(checkBuildLabelViewport())'));test(r.name,r.pass);
 }
 report.errors=JSON.parse(await ev('JSON.stringify(__qaErrors)'));
 await sleep(700);
 const ds=[...denials.values()];
 report.requestGuard={denied:ds.length,acknowledged:ds.filter(d=>d.ack).length,cancelledWithEvent:ds.filter(d=>!d.ack&&d.cancelled&&!d.response).length,unresolved:ds.filter(d=>!d.ack&&!d.cancelled||d.response).length,unexpected};
 check(report.tests.length===8&&report.verifiedDocuments.length===2&&report.errors.length===0&&report.interceptErrors.length===0&&!report.requestGuard.unresolved&&!unexpected.length,'scope, guard or unhandled errors');
 await call('network.removeDataCollector',{collector});

 report.status='PASS';
}
main().catch(e=>{report.error=String(e.stack||e).slice(0,1500);report.documentError=docError;report.documentResponse=completed?{status:completed.status,bytesReceived:completed.bytesReceived}:null}).finally(()=>{fs.writeFileSync('LIVE337-FIREFOX-FINISH-R2-RESULTS.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));try{ws?.close()}catch{}try{browser?.kill()}catch{}server?.close();setTimeout(()=>process.exit(report.status==='PASS'?0:2),200)});
