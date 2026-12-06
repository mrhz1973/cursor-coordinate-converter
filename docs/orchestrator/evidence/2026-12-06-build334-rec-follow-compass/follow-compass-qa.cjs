const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const http=require('node:http');let url,server;const profile=fs.mkdtempSync(path.join(os.tmpdir(),'tmar-gis-live332-'));
const sha='bfd11117674d17164d839875ed670008c2e54a360d84c0ce991dc8448d2debdd';
const body=fs.readFileSync('build334.html');if(crypto.createHash('sha256').update(body).digest('hex')!==sha)throw Error('SHA mismatch');
const report={scope:'Local exact Build334 HTML; isolated profile, synthetic GPS, restrictive loopback CSP, no operational data',url,sha,tests:[],exceptions:[],consoleErrors:[],blockedSecondary:0,status:'INCOMPLETE',startedAt:new Date().toISOString()};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let browser,ws,seq=0;const pending=new Map();
function call(method,params={},ms=30000){return new Promise((resolve,reject)=>{const id=++seq,t=setTimeout(()=>{pending.delete(id);reject(Error(method+' timeout'))},ms);pending.set(id,{resolve,reject,t});ws.send(JSON.stringify({id,method,params}))})}
async function ev(expression,ms=30000){const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true,timeout:ms},ms+5000);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
async function until(fn,label,ms=45000){const end=Date.now()+ms;while(Date.now()<end){try{const x=await fn();if(x)return x}catch{}await sleep(150)}throw Error('TIMEOUT '+label)}
async function test(name,fn){if(!await fn())throw Error(name);report.tests.push(name);console.log('PASS '+name)}
const fixture="(()=>{let next=0,watches=0,last=null;const active=new Map();Object.defineProperty(navigator,'geolocation',{configurable:true,value:{watchPosition(ok,fail){const id=++next;watches++;last=ok;active.set(id,{ok,fail});return id},clearWatch(id){active.delete(id)},getCurrentPosition(ok,fail){if(fail)fail({code:2})}}});window.__qaGps={get active(){return active.size},get watches(){return watches},emit(p){for(const x of active.values())x.ok(p)},late(p){last?.(p)}};window.confirm=()=>true;})();";
async function main(){
 server=http.createServer((req,res)=>{if(req.url==='/gis'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; worker-src blob:; connect-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'"});res.end(body)}else{res.writeHead(404);res.end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));url='http://127.0.0.1:'+server.address().port+'/gis';report.url=url;
 browser=cp.spawn('/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',['--headless=new','--user-data-dir='+profile,'--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--no-first-run','--no-default-browser-check','--disable-extensions','--disable-background-networking','--disable-component-update','--disable-sync','--disable-default-apps','--disable-features=MediaRouter','--window-size=1440,900','about:blank'],{stdio:'ignore'});
 const port=await until(()=>{try{return Number(fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/)[0])}catch{return false}},'CDP port',15000);
 const page=await until(async()=>{const r=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();return r.find(p=>p.type==='page'&&p.url==='about:blank')},'page');
 ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(!p)return;clearTimeout(p.t);pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);return}const p=m.params||{};
 if(m.method==='Fetch.requestPaused'){const allowed=p.resourceType==='Document'&&p.request.url===url||/^(data:|blob:)/.test(p.request.url);if(!allowed)report.blockedSecondary++;call(allowed?'Fetch.continueRequest':'Fetch.failRequest',allowed?{requestId:p.requestId}:{requestId:p.requestId,errorReason:'BlockedByClient'}).catch(()=>{});}
 if(m.method==='Network.responseReceived'&&p.type==='Document'&&p.response.url===url){report.httpStatus=p.response.status;report.documentRequestId=p.requestId;}
 if(m.method==='Runtime.exceptionThrown')report.exceptions.push((p.exceptionDetails.exception?.description||p.exceptionDetails.text).slice(0,500));
 if(m.method==='Runtime.consoleAPICalled'&&p.type==='error')report.consoleErrors.push((p.args||[]).map(a=>a.value??a.description??'').join(' ').slice(0,350));
 };
 await call('Page.enable');await call('Runtime.enable');await call('Network.enable');await call('Network.setCacheDisabled',{cacheDisabled:true});await call('Network.setBypassServiceWorker',{bypass:true});
 await call('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]});
 await call('Page.addScriptToEvaluateOnNewDocument',{source:fixture});
 const nav=await call('Page.navigate',{url},90000);if(nav.errorText)throw Error(nav.errorText);
 await until(()=>ev("document.readyState==='complete'&&typeof APP_BUILD_NUM!=='undefined'&&APP_BUILD_NUM===334&&typeof tmarGpsIntegration==='object'&&!document.body.classList.contains('gis-boot')&&!!document.getElementById('gpsArchiveImport')&&!document.getElementById('gpsArchiveImport').disabled",3000),'live readiness',90000);
 report.browser=await ev('navigator.userAgent');
 const id=(id)=>JSON.stringify(id),ready=()=>ev("!document.getElementById('gpsArchiveImport').disabled");
 const click=async(name,touch=false)=>{const r=await ev("(()=>{const e=document.getElementById("+id(name)+");e.scrollIntoView({block:'nearest'});const b=e.getBoundingClientRect();const x=b.left+b.width/2,y=b.top+b.height/2;const hit=document.elementFromPoint(x,y);return {x,y,w:b.width,h:b.height,hit:!!hit&&e.contains(hit),disabled:e.disabled}})()");if(!r.hit||r.disabled)throw Error("not clickable "+name+" "+JSON.stringify(r));if(touch){await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x,y:r.y}]});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}else{await call('Input.dispatchMouseEvent',{type:'mousePressed',x:r.x,y:r.y,button:'left',clickCount:1});await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:r.x,y:r.y,button:'left',clickCount:1})}await sleep(80)};
 const evaluate=async(fn)=>ev('('+fn.toString()+')()');
 const rect=()=>evaluate(()=>{const b=document.getElementById('gpsRecorderDialog').getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,font:parseFloat(getComputedStyle(document.getElementById('gpsStatSpeed')).fontSize)}});
 const fit=()=>evaluate(()=>{const b=document.getElementById('gpsRecorderDialog').getBoundingClientRect();return b.left>=-1&&b.top>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1});
 const quality=()=>ev("document.getElementById('gpsRecQuality').dataset.quality");
 const $eval=async fn=>evaluate(fn);
 const nearCenter=()=>evaluate(()=>{const r=document.getElementById('miniMap'),p=window.__qaExpectedFix,u=gisMapUsableRect(r),xy=tileMapLatLonToPx(r,p.lat,p.lon);return !!xy&&Math.abs(xy.x-u.cx)<3&&Math.abs(xy.y-u.cy)<3});
 const emit=async(lat,lon,accuracy=4)=>{await sleep(70);await ev("window.__qaExpectedFix="+JSON.stringify({lat,lon})+";__qaGps.emit({timestamp:Date.now(),coords:{latitude:"+lat+",longitude:"+lon+",accuracy:"+accuracy+",altitude:12,altitudeAccuracy:2,speed:1,heading:30}});true")};
 const compass=()=>ev("document.getElementById('gpsCompassEnable').dataset.compassState");
 await test('Build334 opens with no implicit GPS, visible auto-center and compass',async()=>{
   await click('btnGpsRecorder');return evaluate(()=>APP_BUILD_NUM===334&&__qaGps.watches===0&&document.getElementById('gpsRecorderDialog').open&&document.getElementById('gpsFollowRow').getBoundingClientRect().height>0&&document.getElementById('gpsCompassEnable').dataset.compassState==='idle'&&document.getElementById('gpsRecenter').disabled)
 });
 await test('online auto-center disabled, explicit offline policy retained',()=>ev("!state.forceOffline?document.getElementById('gpsFollow').disabled:true"));
 await ev("state.forceOffline=true;state.opsecStrict=true;state.geocodeEnabled=false;state.geocodeReverseAuto=false;state.geocodeBatchLoc=false;updateNetStatus();true");
 await until(()=>ev("!document.getElementById('gpsFollow').disabled"),'offline auto-center enabled',4000);
 await test('explicit REC click centers existing recent position without GPS acquisition',async()=>{
   await ev("window.__qaExpectedFix={lat:0.1,lon:0.2};_gisMapGpsFixTransient={...__qaExpectedFix,tsMs:Date.now(),accM:4};state.lastPoint={lat:0,lon:0};state.viewCenter={lat:1,lon:1};renderTileMap(0,0,state.mapZoom||11);true");
   await click('gpsRecorderMinBtn');await click('btnGpsRecorder');
   return await nearCenter()&&await ev("__qaGps.watches===0&&state.lastPoint.lat===0&&state.lastPoint.lon===0");
 });
 await test('opening with stale position neither acquires nor centers',async()=>{
   await ev("_gisMapGpsFixTransient.tsMs=Date.now()-30000;state.viewCenter={lat:1,lon:1};renderTileMap(0,0,state.mapZoom||11);true");
   await click('gpsRecorderMinBtn');await click('btnGpsRecorder');
   return ev("__qaGps.watches===0&&state.viewCenter.lat===1&&state.viewCenter.lon===1");
 });
 await test('explicit Start centers first fix even if auto-center unchecked',async()=>{
   await ev("document.getElementById('gpsFollow').checked=false;document.getElementById('gpsSeconds').value='3600';document.getElementById('gpsMetres').value='100000';true");
   await click('gpsStart');await until(()=>ev('__qaGps.active===1'),'watch start');await emit(.01,.02);
   await until(nearCenter,'first center',4000);
   return ev("__qaGps.watches===1&&state.lastPoint.lat===0&&state.lastPoint.lon===0");
 });
 await test('auto-center follows valid fixes independent of track sampling',async()=>{
   await click('gpsFollow');await sleep(2150);await emit(.03,.04);
   await until(nearCenter,'follow center',4000);
   return ev("(async()=>{const j=createGpsJournal(window);await j.open();return (await j.currentDraft())?.pointCount===1&&document.getElementById('gpsFollow').checked})()");
 });
 await test('manual browse suspends auto-center without stopping REC',async()=>{
   await ev("document.querySelector('#miniMap .tile-map').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true");
   const v=await ev("JSON.stringify(state.viewCenter)");await sleep(2150);await emit(.06,.08);
   return ev("!document.getElementById('gpsFollow').checked&&__qaGps.active===1&&JSON.stringify(state.viewCenter)==="+JSON.stringify(v));
 });
 await test('reopen REC centers active arrow even with auto-center suspended',async()=>{
   await click('gpsRecorderMinBtn');await click('btnGpsRecorder');
   return await nearCenter()&&await ev("__qaGps.watches===1&&__qaGps.active===1");
 });
 await test('explicit Ricentra centers current fix and preserves zoom',async()=>{
   const z=await ev('state.mapZoom');await ev("state.viewCenter={lat:1,lon:1};renderTileMap(0,0,state.mapZoom);true");
   await click('gpsRecenter');return await nearCenter()&&await ev("state.mapZoom==="+z);
 });
 await test('compass denied visible, no new GPS watcher',async()=>{
   await ev("window.DeviceOrientationEvent=class DeviceOrientationEvent extends Event {static async requestPermission(){return 'denied'}};true");
   await click('gpsCompassEnable');await until(async()=>await compass()==='error','denied compass',4000);
   return ev("document.getElementById('gpsCompassStateLabel').textContent==='Permesso negato'&&__qaGps.watches===1");
 });
 await test('compass unavailable visible, no new GPS watcher',async()=>{
   await ev("window.DeviceOrientationEvent=undefined;true");await click('gpsCompassEnable');
   return await compass()==='error'&&await ev("document.getElementById('gpsCompassStateLabel').textContent==='Non disponibile'&&__qaGps.watches===1");
 });
 await test('compass waits for reading then reports real delivered orientation',async()=>{
   await ev("window.DeviceOrientationEvent=class DeviceOrientationEvent extends Event {static async requestPermission(){return 'granted'}};true");
   await click('gpsCompassEnable');await until(async()=>await compass()==='waiting','compass waiting',4000);
   await ev("(()=>{const e=new Event('deviceorientationabsolute');Object.defineProperties(e,{absolute:{value:true},alpha:{value:90},beta:{value:0},gamma:{value:0}});window.dispatchEvent(e);return true})()");
   await until(async()=>await compass()==='available','compass reading',5000);
   return ev("document.getElementById('gpsCompassStateLabel').textContent.includes('°')&&document.getElementById('gpsCompassEnable').getAttribute('aria-pressed')==='true'&&__qaGps.watches===1");
 });
 await test('compass second click disables sensor and status without changing REC',async()=>{
   await click('gpsCompassEnable');return await compass()==='idle'&&await ev("__qaGps.active===1&&document.getElementById('gpsCompassEnable').getAttribute('aria-pressed')==='false'");
 });
 await test('auto-center cannot operate when forced offline disabled',async()=>{
   await click('gpsFollow');await ev("state.forceOffline=false;updateNetStatus();true");
   await until(()=>ev("document.getElementById('gpsFollow').disabled&&!document.getElementById('gpsFollow').checked"),'offline guard',4000);
   const v=await ev('JSON.stringify(state.viewCenter)');await sleep(2150);await emit(.09,.1);
   await ev("state.forceOffline=true;updateNetStatus();true");
   return ev("JSON.stringify(state.viewCenter)==="+JSON.stringify(v));
 });
 await test('pause stops watcher, leaves saved sample and no implicit restart',async()=>{
   await click('gpsPause');await until(()=>ev("__qaGps.active===0&&!document.getElementById('gpsStart').disabled"),'pause');
   return ev("(async()=>{const j=createGpsJournal(window);await j.open();return (await j.currentDraft())?.status==='paused'&&(await j.currentDraft())?.pointCount===1&&__qaGps.watches===1})()");
 });
 await test('mobile controls reachable with touch',async()=>{
   await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
   await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});await sleep(350);
   return await fit()&&await ev("document.getElementById('gpsFollowRow').getBoundingClientRect().height>0&&document.getElementById('gpsCompassEnable').getBoundingClientRect().height>=43.5");
 });
 await test('no unhandled errors and OPSEC intact',()=>ev("state.forceOffline&&state.opsecStrict&&__qaGps.active===0&&__qaGps.watches===1")&&report.exceptions.length===0&&report.consoleErrors.length===0);
 report.status='PASS';
}
main().catch(e=>report.error=String(e.stack||e).slice(0,1600)).finally(async()=>{report.finishedAt=new Date().toISOString();report.passed=report.tests.length;report.total=17;fs.writeFileSync('FOLLOW-COMPASS-RESULTS.json',JSON.stringify(report,null,2));console.log('RESULT '+JSON.stringify(report));try{if(ws?.readyState===1)await call('Browser.close',{},2000).catch(()=>{})}catch{}try{ws?.close()}catch{}try{browser?.kill()}catch{}server?.close();process.exit(report.status==='PASS'?0:2)});
