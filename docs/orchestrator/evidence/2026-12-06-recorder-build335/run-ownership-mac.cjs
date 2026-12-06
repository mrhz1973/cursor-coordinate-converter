'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),http=require('node:http'),crypto=require('node:crypto');
const root=__dirname,profile=fs.mkdtempSync(path.join(os.tmpdir(),'tmar-gps-ownership-qa-'));
const report={status:'INCOMPLETE',startedAt:new Date().toISOString(),scope:'Two genuine Edge tabs, shared origin and native Web Locks/IndexedDB; synthetic GPS and explicitly simulated page visibility; isolated profile, no live data or provider requests',tests:[],exceptions:[],consoleErrors:[],blockedSecondary:0};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let server,child,port,url,closed=false;const pages=[];
function check(ok,msg){if(!ok)throw Error(msg)}
async function until(fn,msg,ms=15000){const end=Date.now()+ms;while(Date.now()<end){if(await fn())return;await sleep(35)}throw Error('TIMEOUT '+msg)}
async function test(name,fn){await fn();report.tests.push({name,pass:true});console.log('TEST_PASS '+name)}
const fixture=String.raw`(()=>{
 let next=0,watches=0,gets=0,last=null,hidden=false;const active=new Map();
 Object.defineProperty(document,'hidden',{configurable:true,get:()=>hidden});
 Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>hidden?'hidden':'visible'});
 Object.defineProperty(navigator,'geolocation',{configurable:true,value:{watchPosition(ok,fail,opts){const id=++next;watches++;last=ok;active.set(id,{ok,fail,opts});return id},clearWatch(id){active.delete(id)},getCurrentPosition(ok,fail){gets++;if(fail)fail({code:2})}}});
 window.__tmarFakeGps={get active(){return active.size},get watches(){return watches},get gets(){return gets},emit(p){for(const a of active.values())a.ok(p)},late(p){last?.(p)},visibility(v){hidden=!!v;document.dispatchEvent(new Event('visibilitychange'))}};
 window.confirm=()=>true;
})();`;
async function connect(target){
 const ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 let seq=0;const pending=new Map();
 function call(method,params={},timeout=20000){return new Promise((resolve,reject)=>{const id=++seq,timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout '+method))},timeout);pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}))})}
 async function ev(expression,timeout=30000){const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true,timeout},timeout+5000);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}return}
 const p=m.params||{};if(m.method==='Fetch.requestPaused'){const allowed=/^(data:|blob:)/.test(p.request.url);if(!allowed)report.blockedSecondary++;call(allowed?'Fetch.continueRequest':'Fetch.failRequest',allowed?{requestId:p.requestId}:{requestId:p.requestId,errorReason:'BlockedByClient'}).catch(()=>{})}
 if(m.method==='Runtime.exceptionThrown')report.exceptions.push((p.exceptionDetails.exception?.description||p.exceptionDetails.text).slice(0,500));
 if(m.method==='Runtime.consoleAPICalled'&&p.type==='error')report.consoleErrors.push((p.args||[]).map(a=>a.value??a.description??'').join(' ').slice(0,300));};
 const page={call,ev,ws,id:target.id,closed:false};pages.push(page);
 await call('Page.enable');await call('Runtime.enable');await call('Network.enable');await call('Network.setCacheDisabled',{cacheDisabled:true});await call('Network.setBypassServiceWorker',{bypass:true});
 await call('Fetch.enable',{patterns:['Stylesheet','Image','Media','Font','Script','XHR','Fetch','Other'].map(resourceType=>({urlPattern:'*',resourceType,requestStage:'Request'}))});
 await call('Page.addScriptToEvaluateOnNewDocument',{source:fixture});
 return page;
}
async function ready(p){
 await until(()=>p.ev("document.readyState==='complete'&&typeof tmarGpsIntegration==='object'&&document.getElementById('gpsArchiveImport')&&!document.getElementById('gpsArchiveImport').disabled").catch(()=>false),'GIS ready',45000);
 await p.ev("state.forceOffline=true;state.opsecStrict=true;state.geocodeEnabled=false;state.geocodeReverseAuto=false;state.geocodeBatchLoc=false;updateNetStatus();window.__qaJ=createGpsJournal(window);__qaJ.open().then(()=>true)");
}
async function newPage(){const t=await(await fetch('http://127.0.0.1:'+port+'/json/new?about:blank',{method:'PUT'})).json();const p=await connect(t);await p.call('Page.navigate',{url});await ready(p);return p}
async function closePage(p){p.closed=true;await fetch('http://127.0.0.1:'+port+'/json/close/'+p.id);try{p.ws.close()}catch{}}
const click=(p,id)=>p.ev("document.getElementById("+JSON.stringify(id)+").click();true");
const active=p=>p.ev("__tmarFakeGps.active"),draft=p=>p.ev("__qaJ.currentDraft()"),stats=p=>p.ev("({status:document.getElementById('gpsRecorderStatus').textContent,active:__tmarFakeGps.active,watches:__tmarFakeGps.watches,recover:!document.getElementById('gpsRecover').hidden,start:!document.getElementById('gpsStart').disabled,retry:!document.getElementById('gpsRetry').hidden})");
const locks=p=>p.ev("navigator.locks.query().then(v=>v.held.filter(l=>l.name==='tmar-gis-gps-journal-exclusive-v1').length)");
const idle=p=>p.ev("!document.getElementById('gpsArchiveImport').disabled");
let ts=Date.now()-15000;const fix=(n)=>({timestamp:ts+n*1000,coords:{latitude:.0001+n/100000,longitude:.0002+n/100000,accuracy:4,altitude:n,altitudeAccuracy:2,speed:1,heading:30}});
const emit=(p,n)=>p.ev("__tmarFakeGps.emit("+JSON.stringify(fix(n))+");true");
async function configure(p,name){
 await click(p,'btnGpsRecorder');
 await p.ev("if(document.getElementById('gpsRecorderSettings').hidden)document.getElementById('gpsRecorderConfigBtn').click();true");
 for(const [id,value] of [['gpsMode','time'],['gpsSeconds','1']]){
  await until(()=>idle(p),'settings idle');
  await p.ev("(()=>{const e=document.getElementById("+JSON.stringify(id)+");if(e.value!=="+JSON.stringify(value)+"){e.value="+JSON.stringify(value)+";e.dispatchEvent(new Event('change',{bubbles:true}))}return true})()");
  await until(async()=>await idle(p),'settings committed');
 }
 await p.ev("if(!document.getElementById('gpsRecorderSettings').hidden)document.getElementById('gpsRecorderConfigBtn').click();true");
}
async function main(){
 const b=fs.readFileSync(path.join(root,'gps-integration-local.html')),receipt=JSON.parse(fs.readFileSync(path.join(root,'BUILD-RECEIPT.json'),'utf8'));
 report.sha256=crypto.createHash('sha256').update(b).digest('hex');check(report.sha256===receipt.experimentSha256,'experiment hash mismatch');
 server=http.createServer((req,res)=>{if(req.url==='/gis'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; worker-src blob:; connect-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'"});res.end(b)}else{res.writeHead(404);res.end()}});
 await new Promise((r,j)=>{server.on('error',j);server.listen(0,'127.0.0.1',r)});url='http://127.0.0.1:'+server.address().port+'/gis';
 child=cp.spawn('/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',['--headless=new','--user-data-dir='+profile,'--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--no-first-run','--no-default-browser-check','--disable-extensions','--disable-background-networking','--disable-component-update','--disable-sync','--disable-default-apps','--disable-features=MediaRouter','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1','--window-size=1440,900','about:blank'],{stdio:'ignore',windowsHide:true});
 await until(()=>{try{port=Number(fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/)[0]);return !!port}catch{return false}},'DevTools port');
 const t=(await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.type==='page'&&x.url==='about:blank');
 let A=await connect(t);await A.call('Page.navigate',{url});await ready(A);let B=await newPage();
 report.browser=await A.ev('navigator.userAgent');
 await test('two real same-origin tabs boot without GPS',async()=>{check(A.id!==B.id,'same target');check(await active(A)===0&&await active(B)===0,'autostart');check(await locks(A)===0,'boot lock');await configure(A,'Concurrent synthetic');await configure(B,'Concurrent synthetic')});
 await test('simultaneous explicit starts permit exactly one GPS watcher',async()=>{
  await Promise.all([click(A,'gpsStart'),click(B,'gpsStart')]);
  await until(async()=>await active(A)+await active(B)===1,'one watcher');
  await until(async()=>await locks(A)===1,'one native lock');
  if(await active(B)===1){const t=A;A=B;B=t}
  await until(async()=>await idle(B),'peer idle');check(await active(A)===1&&await active(B)===0,'duplicate watcher');
  const r=await draft(A);check(r.status==='recording'&&r.segmentCount===1,'recording row');
 });
 await test('foreign recovery cannot take over a living recorder',async()=>{
  await until(async()=>(await stats(B)).recover,'foreign recover visible');await click(B,'gpsRecover');
  await until(async()=> (await stats(B)).status.includes('GPS_OTHER_TAB_ACTIVE'),'recovery rejected');
  check(await active(A)===1&&await active(B)===0&&await locks(A)===1,'owner changed');
  await emit(A,1);await until(async()=>(await draft(A))?.pointCount===1,'first commit');
 });
 await test('foreign reset is refused while recording; backup remains readable',async()=>{
  const r=await B.ev("tmarGpsIntegration.assertResetAllowed().then(()=>false,()=>true)");check(r===true,'reset permitted');
  const b=await B.ev("__qaJ.archiveBackup()");check(b.entries.length===1&&b.entries[0].document.samples.length===1,'backup invalid');
 });
 await test('write abort retains exclusive lock until pending sample is committed',async()=>{
  await A.ev("window.__origAdd=IDBObjectStore.prototype.add;IDBObjectStore.prototype.add=function(...a){const q=__origAdd.apply(this,a);if(this.name==='samples')this.transaction.abort();return q};true");
  await emit(A,2);await until(async()=>(await stats(A)).retry,'retry visible');
  check(await active(A)===0&&await locks(A)===1,'lock released on failure');
  await click(B,'gpsRecover');await until(async()=>(await stats(B)).status.includes('GPS_OTHER_TAB_ACTIVE'),'recovery refused pending');
  await A.ev("IDBObjectStore.prototype.add=__origAdd;true");await click(A,'gpsRetry');
  await until(async()=>{const r=await draft(A);return r?.status==='paused'&&r.pointCount===2},'retry commit');
  await until(async()=>await locks(A)===0,'lock released');check(await active(B)===0,'foreign start');
 });
 await test('another tab can explicitly resume committed paused draft without loss',async()=>{
  await until(async()=>(await stats(B)).start&&await idle(B),'peer sees paused');await click(B,'gpsStart');await until(async()=>await active(B)===1,'B resumes');
  check(await active(A)===0&&await locks(B)===1,'single owner');
  await emit(B,3);await until(async()=>(await draft(B))?.pointCount===3,'third point');
  const r=await draft(B);check(r.segmentCount===2,'separate segment');
 });
 await test('simulated hidden page clears GPS and releases lock after pause',async()=>{
  await B.ev("__tmarFakeGps.visibility(true);true");
  await until(async()=>{const r=await draft(B);return r?.status==='paused'&&await active(B)===0&&await locks(B)===0},'hidden pause');
  await B.ev("__tmarFakeGps.visibility(false);true");await sleep(300);check(await active(B)===0,'automatic resume');
 });
 await test('abrupt owner context closure does not allow silent sensor restart',async()=>{
  await until(async()=>(await stats(A)).start&&await idle(A),'A sees paused');await click(A,'gpsStart');await until(async()=>await active(A)===1,'A resumes');
  await emit(A,4);await until(async()=>(await draft(A))?.pointCount===4,'fourth point');
  // Suppress only lifecycle events in this test target to model sudden process termination.
  // Browser releases the native lock when the target is destroyed; IDB row remains recording.
  await A.ev("window.addEventListener('pagehide',e=>e.stopImmediatePropagation(),{capture:true});document.addEventListener('visibilitychange',e=>e.stopImmediatePropagation(),{capture:true});true");
  await closePage(A);await until(async()=>await locks(B)===0,'closed owner lock released');
  const r=await draft(B);check(r?.pointCount===4,'committed points lost');check(await active(B)===0,'B started automatically');
  if(r.status==='recording'){await until(async()=>(await stats(B)).recover,'orphan visible');await click(B,'gpsRecover');await until(async()=>(await draft(B))?.status==='paused','explicit orphan recovery');report.orphanRecovered=true}else{report.orphanRecovered=false;check(r.status==='paused','unexpected post-close status')}
  check(await active(B)===0,'recovery autostart');
 });
 await test('explicit stop/save retains every committed sample and segment',async()=>{
  await until(async()=>await idle(B),'B idle');await click(B,'gpsStop');await until(async()=>(await draft(B))?.status==='stopped','stop');await B.ev("document.getElementById('gpsName').value='Concurrent synthetic';true");await click(B,'gpsSave');
  await until(async()=>await draft(B)===null&&await idle(B),'save');
  const a=await B.ev("__qaJ.archiveBackup()");check(a.entries.length===1&&a.entries[0].document.samples.length===4,'saved samples mismatch');
  check(a.entries[0].document.samples.map(s=>s.fix.altitude).join(',')==='1,2,3,4','altitudes lost');
  check(a.entries[0].document.samples.map(s=>s.segment).join(',')==='0,0,1,2','segments lost');report.committedPoints=4;
 });
 await test('reset reservation excludes concurrent writer and releases on abort',async()=>{
  const C=await newPage();await configure(C,'Reset race');
  await B.ev("tmarGpsIntegration.beginFullReset().then(()=>true)");check(await locks(B)===1,'reset lock missing');
  await click(C,'gpsStart');await until(async()=>(await stats(C)).status.includes('GPS_OTHER_TAB_ACTIVE'),'reset excludes start');check(await active(C)===0&&await draft(C)===null,'reset writer created');
  await B.ev("tmarGpsIntegration.resetAborted().then(()=>true)");await until(async()=>await locks(C)===0,'reset released');
  await click(C,'gpsStart');await until(async()=>await active(C)===1,'start after aborted reset');await click(C,'gpsPause');await until(async()=>await locks(C)===0,'pause after reset');await closePage(C);
 });
 report.status=report.tests.every(t=>t.pass)&&!report.exceptions.length&&!report.consoleErrors.length?'PASS':'FAIL';
}
main().catch(e=>{report.error=String(e.stack||e).slice(0,1800)}).finally(async()=>{report.finishedAt=new Date().toISOString();report.passed=report.tests.filter(t=>t.pass).length;report.total=10;fs.writeFileSync(path.join(root,'OWNERSHIP-MAC-RESULTS.json'),JSON.stringify(report,null,2));console.log('RESULT '+JSON.stringify(report));try{const p=pages.find(x=>!x.closed&&x.ws.readyState===1);if(p)await p.call('Browser.close',{},2000).catch(()=>{})}catch{}for(const p of pages)try{p.ws.close()}catch{}if(child&&child.exitCode===null)try{child.kill()}catch{}if(server)server.close();for(let i=0;i<8;i++){try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:1});break}catch{await sleep(250)}}process.exit(report.status==='PASS'?0:2)});
