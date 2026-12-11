'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),http=require('node:http'),crypto=require('node:crypto');
const repo=process.argv[2],out=process.argv[3],git='C:\\Program Files\\Git\\cmd\\git.exe',edge='C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const ok=(v,m)=>{if(!v)throw Error(m)};
const g=(...a)=>cp.execFileSync(git,['-C',repo,...a],{windowsHide:true,maxBuffer:32*1024*1024});
const receipt=JSON.parse(fs.readFileSync(path.join(out,'COMPOSITION.json'),'utf8'));
const candidate=fs.readFileSync(path.join(repo,'coordinate_converter Claude.html'));
ok(receipt.build===339&&receipt.baseHead==='fc0e7d8456812494073a2e16db1e8e1bc33ebd0d','composition receipt');
ok(sha(candidate)==='305d1e9939aec320413a36f03baefdacff308d0793db15f89adf20a426ba0608'&&candidate.length===11562742,'candidate identity');
ok(sha(candidate)===receipt.candidateSha256&&receipt.fullReverseExact&&receipt.metadataReverseExact&&receipt.inlineSyntaxPass===2,'composition guards');
const report={status:'INCOMPLETE',scope:'Single integrated exact Build339 browser test, REC consent and lifecycle; prior zoom and HUD evidence retained separately',...receipt,startedAt:new Date().toISOString(),scenarios:[],exceptions:[],consoleErrors:[],interceptErrors:[],blockedSecondary:0};
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'tmar-compass-open-profile-')),sleep=ms=>new Promise(r=>setTimeout(r,ms));let server,child,ws,seq=0,url;const pending=new Map();
function call(method,params={},timeout=15000){return new Promise((resolve,reject)=>{const id=++seq,timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout '+method))},timeout);pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}))})}
async function ev(expression,timeout=15000){const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true,timeout},timeout+3000);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
async function until(expr,label){for(let i=0;i<100;i++){try{if(await ev(expr,2000))return}catch{}await sleep(150)}throw Error('not ready '+label)}
const fixture=String.raw`(()=>{
 const active=new Set(),orientation={deviceorientation:new Set(),deviceorientationabsolute:new Set()};
 let watches=0,gets=0,permissions=0,next=0;
 Object.defineProperty(navigator,'geolocation',{configurable:true,value:{watchPosition(){watches++;const id=++next;active.add(id);return id},getCurrentPosition(ok,fail){gets++;if(fail)fail({code:1})},clearWatch(id){active.delete(id)}}});
 function MockOrientation(){}
 MockOrientation.requestPermission=()=>{permissions++;return Promise.resolve('granted')};
 Object.defineProperty(window,'DeviceOrientationEvent',{configurable:true,value:MockOrientation});
 const add=window.addEventListener.bind(window),remove=window.removeEventListener.bind(window);
 window.addEventListener=(type,listener,...args)=>{if(orientation[type]){orientation[type].add(listener);return}return add(type,listener,...args)};
 window.removeEventListener=(type,listener,...args)=>{if(orientation[type]){orientation[type].delete(listener);return}return remove(type,listener,...args)};
 window.__qaSignals=()=>({watches,gets,permissions,active:active.size,orientation:orientation.deviceorientation.size+orientation.deviceorientationabsolute.size});
})()`;
async function signals(){return await ev('window.__qaSignals()')}
async function assertSignals(name,expected){const actual=await signals();report.scenarios.push({name,actual,expected,pass:Object.keys(expected).every(k=>actual[k]===expected[k])});ok(report.scenarios.at(-1).pass,name+' '+JSON.stringify(actual))}
async function main(){
 server=http.createServer((req,res)=>{if(req.url==='/gis'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; worker-src blob:; connect-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'"});res.end(candidate)}else{res.writeHead(404);res.end()}});
 await new Promise((r,j)=>{server.on('error',j);server.listen(0,'127.0.0.1',r)});url='http://127.0.0.1:'+server.address().port+'/gis';
 child=cp.spawn(edge,['--headless=new','--user-data-dir='+profile,'--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--no-first-run','--no-default-browser-check','--disable-extensions','--disable-background-networking','--disable-component-update','--disable-sync','--disable-default-apps','--disable-features=MediaRouter','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1','about:blank'],{stdio:'ignore',windowsHide:true});
 let port;for(let i=0;i<100;i++){try{port=Number(fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/)[0]);if(port)break}catch{}await sleep(150)}ok(port,'DevTools unavailable');
 const page=(await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.type==='page'&&x.url==='about:blank');ok(page,'isolated page absent');
 ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}return}const p=m.params||{};
 if(m.method==='Fetch.requestPaused'){const allowed=p.request.url===url||/^(data:|blob:)/.test(p.request.url);if(!allowed)report.blockedSecondary++;call(allowed?'Fetch.continueRequest':'Fetch.failRequest',allowed?{requestId:p.requestId}:{requestId:p.requestId,errorReason:'BlockedByClient'}).catch(e=>report.interceptErrors.push(String(e).slice(0,180)))}
 if(m.method==='Runtime.exceptionThrown')report.exceptions.push((p.exceptionDetails.exception?.description||p.exceptionDetails.text).slice(0,300));
 if(m.method==='Runtime.consoleAPICalled'&&p.type==='error')report.consoleErrors.push((p.args||[]).map(a=>a.value??a.description??'').join(' ').slice(0,300))};
 for(const method of ['Page.enable','Runtime.enable','Network.enable'])await call(method);
 await call('Network.setCacheDisabled',{cacheDisabled:true});await call('Network.setBypassServiceWorker',{bypass:true});
 await call('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]});
 await call('Page.addScriptToEvaluateOnNewDocument',{source:fixture});
 async function load(width,height,mobile){
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});await call('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:5});
  const nav=await call('Page.navigate',{url});ok(!nav.errorText,'navigation '+nav.errorText);
  await until("document.readyState==='complete' && typeof tmarGpsIntegration==='object' && !document.documentElement.classList.contains('gis-boot') && !document.body.classList.contains('gis-boot') && document.getElementById('gpsArchiveImport')&&!document.getElementById('gpsArchiveImport').disabled",'GIS');
  if(!report.browser)report.browser=await ev('navigator.userAgent');
  await ev("state.forceOffline=true;state.opsecStrict=true;state.geocodeEnabled=false;state.geocodeReverseAuto=false;state.geocodeBatchLoc=false;updateNetStatus();true");
 }
 const click=id=>ev("document.getElementById("+JSON.stringify(id)+").click();true");
 const zero={watches:0,gets:0,permissions:0,active:0,orientation:0};
 await load(1440,900,false);
 ok(await ev("APP_BUILD_NUM===339&&APP_BUILD_ID==='GPS-REC-HUD-A'"),'desktop build identity');
 await assertSignals('desktop boot passive',zero);
 await click('btnGpsRecorder');await until("document.getElementById('gpsRecorderDialog').open",'desktop REC');
 ok(await ev("!document.getElementById('gpsRecorderDialog').matches(':modal')&&document.getElementById('gpsRecorderDialog').getAttribute('aria-modal')==='false'"),'GIS nonmodal lifecycle');
 await assertSignals('desktop opening passive',zero);
 await click('gpsRecorderConfigBtn');await until("!document.getElementById('gpsRecorderSettings').hidden",'desktop settings');
 await assertSignals('desktop settings passive',zero);
 await click('gpsRecorderConfigBtn');
 await click('gpsCompassEnable');await until('window.__qaSignals().permissions===1&&window.__qaSignals().orientation===2','explicit compass');
 await assertSignals('desktop explicit compass',{...zero,permissions:1,orientation:2});
 await click('btnGpsRecorder');await until("!document.getElementById('gpsRecorderDialog').open&&window.__qaSignals().orientation===0",'desktop minimize');
 await assertSignals('desktop minimize releases idle compass',{...zero,permissions:1});
 await click('btnGpsRecorder');await until("document.getElementById('gpsRecorderDialog').open",'desktop reopen');
 await assertSignals('desktop reopen passive',{...zero,permissions:1});
 await click('btnGpsRecorder');
 await ev("document.body.classList.remove('gis-mode');tmarGpsIntegration.open(false);true");
 ok(await ev("document.getElementById('gpsRecorderDialog').open&&document.getElementById('gpsRecorderDialog').matches(':modal')&&document.getElementById('gpsRecorderDialog').getAttribute('aria-modal')==='true'"),'non-GIS modal lifecycle');
 await assertSignals('non-GIS opening passive',{...zero,permissions:1});
 await ev("document.getElementById('gpsRecorderDialog').dispatchEvent(new Event('cancel',{cancelable:true}));document.body.classList.add('gis-mode');true");
 ok(await ev("!document.getElementById('gpsRecorderDialog').open"),'scoped cancel');
 await load(390,844,true);
 ok(await ev("APP_BUILD_NUM===339&&APP_BUILD_ID==='GPS-REC-HUD-A'"),'mobile build identity');
 await assertSignals('mobile boot passive',zero);
 await click('btnGpsRecorder');await until("!document.getElementById('gpsMobileHud').hidden",'mobile HUD');
 ok(await ev("!document.getElementById('gpsRecorderDialog').open"),'mobile HUD map visible');
 await assertSignals('mobile opening passive',zero);
 await click('gpsHudOptions');await until("document.getElementById('gpsRecorderDialog').open&&!document.getElementById('gpsRecorderSettings').hidden",'mobile settings');
 ok(await ev("(()=>{const x=document.getElementById('gpsHudReturn');return x.classList.contains('app-modal-close')&&!x.querySelector('svg')&&x.getBoundingClientRect().width>=44})()"),'standard mobile close');
 await assertSignals('mobile settings passive',zero);
 await click('gpsHudReturn');await until("!document.getElementById('gpsRecorderDialog').open",'mobile back');
 await click('gpsHudNorth');await assertSignals('mobile orientation before Start passive',zero);
 await until("!document.getElementById('gpsHudAction').disabled",'Start enabled');
 await click('gpsHudAction');await until("window.__qaSignals().active===1&&document.getElementById('gpsHudAction').dataset.action==='pause'&&!document.getElementById('gpsHudAction').disabled",'Start settled');
 await assertSignals('mobile explicit Start',{watches:1,gets:0,permissions:1,active:1,orientation:2});
 await click('gpsHudAction');await until("window.__qaSignals().active===0&&document.getElementById('gpsHudAction').dataset.action==='start'&&!document.getElementById('gpsHudAction').disabled",'pause settled');
 ok(await ev("document.getElementById('gpsHudNorth').getAttribute('aria-pressed')==='true'&&document.getElementById('gpsFinish').hidden&&document.getElementById('gpsMobileHud').dataset.recState==='paused'"),'pause UI');
 await assertSignals('mobile pause stops GPS with permitted compass available',{watches:1,gets:0,permissions:1,active:0,orientation:2});
 await click('gpsHudToggle');await until("document.getElementById('gpsMobileHud').hidden&&window.__qaSignals().orientation===0",'minimize paused');
 await assertSignals('mobile minimize paused releases compass',{watches:1,gets:0,permissions:1,active:0,orientation:0});
 await click('btnGpsRecorder');await until("!document.getElementById('gpsMobileHud').hidden",'mobile reopen');
 ok(await ev("document.getElementById('gpsHudAction').dataset.action==='start'&&document.getElementById('gpsFinish').hidden"),'paused draft resumable');
 await assertSignals('mobile reopen remains passive',{watches:1,gets:0,permissions:1,active:0,orientation:0});
 ok(!report.exceptions.length&&!report.consoleErrors.length&&!report.interceptErrors.length,'browser errors '+JSON.stringify([report.exceptions,report.consoleErrors,report.interceptErrors]));
 report.status='PASS';
}
main().catch(e=>{report.error=String(e.stack||e).slice(0,2500)}).finally(async()=>{report.finishedAt=new Date().toISOString();report.passed=report.scenarios.filter(s=>s.pass).length;report.total=report.scenarios.length;fs.writeFileSync(path.join(out,'QA-RESULTS.json'),JSON.stringify(report,null,2)+'\n');console.log('RESULT '+JSON.stringify(report));try{if(ws&&ws.readyState===1){await call('Browser.close',{},2000).catch(()=>{});ws.close()}}catch{}if(child&&child.exitCode===null)try{child.kill()}catch{}if(server)server.close();for(let i=0;i<8;i++){try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:1});break}catch{await sleep(200)}}process.exit(report.status==='PASS'?0:2)});
