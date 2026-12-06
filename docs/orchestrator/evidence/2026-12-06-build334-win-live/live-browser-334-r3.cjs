'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),crypto=require('node:crypto');
const root=__dirname,url='https://ionos-n8n-new.tailc01234.ts.net/gis?v=bfd11117',host=new URL(url).hostname;
const expected='bfd11117674d17164d839875ed670008c2e54a360d84c0ce991dc8448d2debdd';
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'tmar-abqa334-win-'));
const report={status:'INCOMPLETE',scope:'Canonical live HTTPS document; isolated Windows Edge profile; synthetic GPS and compass; block all secondary external requests; standard TLS; no content substitution',startedAt:new Date().toISOString(),url,tests:[],exceptions:[],errors:[],blockedSecondary:0};
let child,ws,seq=0;const pending=new Map(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
function call(method,params={},timeout=20000){return new Promise((resolve,reject)=>{const id=++seq,timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout '+method))},timeout);pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}))})}
async function ev(expression,timeout=30000){const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true,timeout},timeout+5000);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
const fixture='(()=>{let next=0,watches=0,gets=0,active=new Map();Object.defineProperty(navigator,"geolocation",{configurable:true,value:{watchPosition(ok,fail){watches++;const id=++next;active.set(id,{ok,fail});return id},clearWatch(id){active.delete(id)},getCurrentPosition(ok,fail){gets++;fail?.({code:2})}}});window.__tmarFakeGps={get active(){return active.size},get watches(){return watches},get gets(){return gets},emit(p){for(const a of active.values())a.ok(p)}};function Orientation(){};Orientation.requestPermission=()=>Promise.resolve("granted");Object.defineProperty(window,"DeviceOrientationEvent",{configurable:true,value:Orientation});window.confirm=()=>true;})();';
async function main(){
 child=cp.spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',['--headless=new','--user-data-dir='+profile,'--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--no-first-run','--no-default-browser-check','--disable-extensions','--disable-background-networking','--disable-component-update','--disable-sync','--disable-default-apps','--disable-features=MediaRouter','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE '+host+', EXCLUDE localhost, EXCLUDE 127.0.0.1','--window-size=1440,900','about:blank'],{stdio:'ignore',windowsHide:true});
 let port;for(let i=0;i<100;i++){try{port=Number(fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/)[0]);if(port)break}catch{}await sleep(200)}
 if(!port)throw Error('DevTools unavailable');
 const page=(await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(p=>p.type==='page'&&p.url==='about:blank');if(!page)throw Error('fresh page missing');
 ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 let docId=null,docFinished=false,docFailure=null;
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}return}
 const p=m.params||{};
 if(m.method==='Fetch.requestPaused'){const allowed=p.request.url.startsWith('data:')||p.request.url.startsWith('blob:');if(!allowed){report.blockedSecondary++;let host="unknown";try{host=new URL(p.request.url).hostname}catch{}const key=p.resourceType+":"+host;report.secondaryGroups??={};report.secondaryGroups[key]=(report.secondaryGroups[key]||0)+1;}call(allowed?'Fetch.continueRequest':'Fetch.failRequest',allowed?{requestId:p.requestId}:{requestId:p.requestId,errorReason:'BlockedByClient'}).catch(()=>{})}
 if(m.method==='Network.responseReceived'&&p.type==='Document'&&p.response.url===url){docId=p.requestId;report.document={status:p.response.status,protocol:p.response.protocol,securityState:p.response.securityState,encoding:Object.entries(p.response.headers).find(([k])=>k.toLowerCase()==='content-encoding')?.[1]??'identity',transferEncoding:Object.entries(p.response.headers).find(([k])=>k.toLowerCase()==='transfer-encoding')?.[1]??null};}
 if(m.method==='Network.loadingFinished'&&p.requestId===docId){docFinished=true;report.document.encodedLength=p.encodedDataLength}
 if(m.method==='Network.loadingFailed'&&p.requestId===docId){docFailure=p.errorText;report.document.error=docFailure}
 if(m.method==='Runtime.exceptionThrown')report.exceptions.push((p.exceptionDetails.exception?.description||p.exceptionDetails.text).slice(0,350));
 if(m.method==='Runtime.consoleAPICalled'){const a=p.args?.[0]?.value;if(typeof a==='string'&&a.startsWith('TEST_PASS ')){report.tests.push({name:a.slice(10),pass:true});console.log(a)}else if(p.type==='error')report.errors.push((p.args||[]).map(a=>a.value??a.description??'').join(' ').slice(0,350))}
 };
 await call('Page.enable');await call('Runtime.enable');await call('Network.enable',{maxTotalBufferSize:160000000,maxResourceBufferSize:64000000,enableDurableMessages:true});await call('Network.setCacheDisabled',{cacheDisabled:true});await call('Network.setBypassServiceWorker',{bypass:true});
 await call('Fetch.enable',{patterns:['Stylesheet','Image','Media','Font','Script','XHR','Fetch','Other'].map(resourceType=>({urlPattern:'*',resourceType,requestStage:'Request'}))});await call('Page.addScriptToEvaluateOnNewDocument',{source:fixture});
 const start=Date.now();const nav=await call('Page.navigate',{url},60000);if(nav.errorText)throw Error('navigation '+nav.errorText);
 for(let i=0;i<240&&!docFinished&&!docFailure;i++)await sleep(250);
 report.transferMs=Date.now()-start;if(docFailure)throw Error(docFailure);if(!docFinished||!docId)throw Error('document transfer incomplete or timed out');
 const body=await call('Network.getResponseBody',{requestId:docId},30000);
 const b=Buffer.from(body.body,body.base64Encoded?'base64':'utf8');report.document.decodedBytes=b.length;report.document.sha256=crypto.createHash('sha256').update(b).digest('hex');if(report.document.sha256!==expected||report.document.status!==200||report.document.securityState!=='secure')throw Error('live document integrity/TLS failed');
 let ready=false;for(let i=0;i<120;i++){try{ready=await ev("document.readyState==='complete'&&typeof tmarGpsIntegration==='object'&&!document.body.classList.contains('gis-boot')&&document.getElementById('gpsArchiveImport')&&!document.getElementById('gpsArchiveImport').disabled",2000)}catch{}if(ready)break;await sleep(250)}
 if(!ready)throw Error('GIS boot incomplete');
 report.browser=await ev('navigator.userAgent');console.log('LIVE_INTEGRITY_PASS');
 const testSource=fs.readFileSync(path.join(root,'live-tests-r3.js'),'utf8');report.testSha256=crypto.createHash('sha256').update(testSource).digest('hex');await ev(testSource+'\ntrue');const result=await ev('runLiveTests()',90000);report.tests=result.tests;
 report.passed=report.tests.filter(x=>x.pass).length;report.total=report.tests.length;report.status=report.passed===report.total&&!report.exceptions.length&&!report.errors.some(x=>x.startsWith('GPS_OVERLAY'))?'PASS':'FAIL';
}
main().catch(e=>{report.error=String(e.stack||e).slice(0,1200);report.passed=report.tests.length}).finally(async()=>{report.finishedAt=new Date().toISOString();fs.writeFileSync(path.join(root,'LIVE-BROWSER-R3-RESULTS.json'),JSON.stringify(report,null,2));console.log('RESULT '+JSON.stringify(report));try{if(ws&&ws.readyState===1){await call('Browser.close',{},2000).catch(()=>{});ws.close()}}catch{}if(child&&child.exitCode===null)try{child.kill()}catch{}for(let i=0;i<8;i++){try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:1});break}catch{await sleep(250)}}process.exit(report.status==='PASS'?0:2)});
