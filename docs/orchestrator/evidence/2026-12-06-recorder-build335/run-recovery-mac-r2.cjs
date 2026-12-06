'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),http=require('node:http'),crypto=require('node:crypto');
const root=__dirname,profile=fs.mkdtempSync(path.join(os.tmpdir(),'tmar-gps-ownership-qa-'));
const report={status:'INCOMPLETE',startedAt:new Date().toISOString(),scope:'Isolated Edge tabs; synthetic orphan journal; native pointer/touch emulation, rollback to actual Build334, Web Locks capability fallback and confirmed full reset of fixtures',tests:[],exceptions:[],consoleErrors:[],blockedSecondary:0};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let server,child,port,url,closed=false,served,legacy;const pages=[];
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
async function configure(p,name){await click(p,'btnGpsRecorder');await p.ev("if(document.getElementById('gpsRecorderSettings').hidden)document.getElementById('gpsRecorderConfigBtn').click();document.getElementById('gpsName').value="+JSON.stringify(name)+";document.getElementById('gpsMode').value='time';document.getElementById('gpsSeconds').value='1';true")}
async function main(){
 const b=fs.readFileSync(path.join(root,'gps-integration-local.html')),receipt=JSON.parse(fs.readFileSync(path.join(root,'BUILD-RECEIPT.json'),'utf8'));
 report.sha256=crypto.createHash('sha256').update(b).digest('hex');check(report.sha256===receipt.experimentSha256,'experiment hash mismatch');
 legacy=fs.readFileSync(path.join(root,"..","identity.html"));if(crypto.createHash("sha256").update(legacy).digest("hex")!=="bfd11117674d17164d839875ed670008c2e54a360d84c0ce991dc8448d2debdd")throw Error("legacy SHA mismatch");served=b;server=http.createServer((req,res)=>{if(req.url==='/gis'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; worker-src blob:; connect-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'"});res.end(served)}else{res.writeHead(404);res.end()}});
 await new Promise((r,j)=>{server.on('error',j);server.listen(0,'127.0.0.1',r)});url='http://127.0.0.1:'+server.address().port+'/gis';
 child=cp.spawn('/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',['--headless=new','--user-data-dir='+profile,'--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--no-first-run','--no-default-browser-check','--disable-extensions','--disable-background-networking','--disable-component-update','--disable-sync','--disable-default-apps','--disable-features=MediaRouter','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1','--window-size=1440,900','about:blank'],{stdio:'ignore',windowsHide:true});
 await until(()=>{try{port=Number(fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/)[0]);return !!port}catch{return false}},'DevTools port');
 const t=(await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.type==='page'&&x.url==='about:blank');
 let A=await connect(t);await A.call('Page.navigate',{url});await ready(A);
 let B=await newPage();report.browser=await A.ev('navigator.userAgent');
 let savedId,expectedDoc,legacyId;
 await test('orphan journal fixture: explicit recovery preserves committed points',async()=>{
  const cfg={name:"Orphan synthetic",sampling:{mode:"time",seconds:1,metres:5,accuracy:null},style:{color:"#aa2255",lineStyle:"solid",width:3,opacity:.9,cursor:"arrow",cursorSize:24}};
  const point={lat:.01,lon:.02,ts:Date.now()-1000,accuracy:4,altitude:-12,altitudeAccuracy:2,altitudeReference:"WGS84-ellipsoid-web-api",speed:1,heading:30,compass:null,barometricAltitude:null,pressureHpa:null};
  const row=await A.ev("(async()=>{let r=await __qaJ.create("+JSON.stringify(cfg)+");r=await __qaJ.start(r.id,r.rev);return await __qaJ.append(r.id,r.rev,["+JSON.stringify(point)+"])})()");
  check(row.status==="recording"&&row.pointCount===1,"orphan seed");check(await locks(A)===0&&await active(A)===0,"fixture acquired sensor or lock");
  await B.call("Page.reload",{ignoreCache:true});await ready(B);await click(B,"btnGpsRecorder");
  await until(async()=>(await stats(B)).recover,"orphan control");await click(B,"gpsRecover");
  await until(async()=>{const r=await draft(B);return r?.status==="paused"&&r.pointCount===1&&await locks(B)===0},"orphan recover");
  check(await active(B)===0,"recovery autostart");
  await click(B,"gpsStop");await until(async()=>(await draft(B))?.status==="stopped"&&await idle(B),"stop recovered");await click(B,"gpsSave");
  await until(async()=>await draft(B)===null&&await idle(B),"save orphan");
  const rows=await B.ev("__qaJ.list()");check(rows.length===1&&rows[0].visible,"saved orphan");savedId=rows[0].id;expectedDoc=await B.ev("__qaJ.snapshot("+JSON.stringify(savedId)+")");
  check(expectedDoc.samples[0].fix.altitude===-12&&expectedDoc.samples[0].fix.ts===point.ts,"orphan sample changed");
 });
 const rect=p=>p.ev("(()=>{const r=document.getElementById('gpsRecorderDialog').getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}})()");
 async function mouse(p,type,x,y,buttons){await p.call("Input.dispatchMouseEvent",{type,x,y,button:type==="mouseMoved"?"none":"left",buttons,clickCount:type==="mouseMoved"?0:1})}
 await test('desktop pointer drag moves compact panel and persists position',async()=>{
  await B.call("Page.bringToFront");if(!await B.ev("document.getElementById('gpsRecorderDialog').open"))await click(B,"btnGpsRecorder");const before=await rect(B);
  const a=await B.ev("(()=>{const r=document.getElementById('gpsRecorderTitle').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
  await mouse(B,"mousePressed",a.x,a.y,1);await mouse(B,"mouseMoved",a.x-130,a.y+35,1);await mouse(B,"mouseReleased",a.x-130,a.y+35,0);
  const after=await rect(B);check(Math.abs(after.x-(before.x-130))<3&&Math.abs(after.y-(before.y+35))<3,"desktop drag "+JSON.stringify({before,after}));await sleep(700);
  const saved=await B.ev("JSON.parse(localStorage.getItem(UI_STORAGE_KEY)).panels.gpsRecorder");check(saved.touched&&Math.abs(saved.left-after.x)<3,"layout not saved");
 });
 await test('desktop pointer resize works through existing edge handles',async()=>{
  const before=await rect(B),handle=await B.ev("(()=>{const h=document.querySelector('#gpsRecorderDialog [data-handle=se]');if(!h)return null;const r=h.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height}})()");
  check(handle&&handle.w>0&&handle.h>0,"resize handle absent");
  await mouse(B,"mousePressed",handle.x,handle.y,1);await mouse(B,"mouseMoved",handle.x+45,handle.y+30,1);await mouse(B,"mouseReleased",handle.x+45,handle.y+30,0);
  const after=await rect(B);check(after.w>before.w+25&&after.h>before.h+15,"resize "+JSON.stringify({before,after}));
 });
 await test('touch drag works in emulated 390x844 viewport',async()=>{
  await B.call("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});await B.call("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:5});await sleep(500);
  const before=await rect(B),a=await B.ev("(()=>{const r=document.getElementById('gpsRecorderTitle').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
  await B.call("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[a]});await B.call("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:a.x,y:a.y+35}]});await B.call("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await sleep(200);
  const after=await rect(B);check(after.y>before.y+20&&after.x>=-1&&after.x+after.w<=391&&after.y+after.h<=845,"touch drag "+JSON.stringify({before,after}));
  await B.call("Emulation.clearDeviceMetricsOverride");await B.call("Emulation.setTouchEmulationEnabled",{enabled:false});await sleep(200);
 });
 await test('rollback to actual Build334 preserves journal and legacy waypoint',async()=>{
  await closePage(A);
  legacyId=await B.ev("(()=>{ensureMapWaypointsState();const ok=waypointAdd(.001,.002,'Rollback synthetic',{from:'qa'},{allowNearDuplicate:true});if(!ok)throw Error('waypointAdd');if(!saveStoreReported().ok)throw Error('persist');return state.mapWaypoints.at(-1).id})()");
  served=legacy;await B.call("Page.reload",{ignoreCache:true});
  await until(()=>B.ev("document.readyState==='complete'&&typeof APP_BUILD_ID!=='undefined'&&APP_BUILD_ID==='GPS-TRACK-RECORDING-A-FIX2'&&!document.body.classList.contains('gis-boot')").catch(()=>false),"334 boot",45000);
  check(await B.ev("!!document.getElementById('btnGpsRecorder')&&__tmarFakeGps.watches===0"),"wrong rollback UI");
  check(await B.ev("state.mapWaypoints.some(p=>p.id==="+JSON.stringify(legacyId)+")"),"legacy lost after rollback");
  const raw=await B.ev("new Promise((resolve,reject)=>{const q=indexedDB.open('CoordConvGpsJournal');q.onupgradeneeded=()=>{q.transaction.abort();reject(Error('DB missing'))};q.onerror=()=>reject(q.error);q.onsuccess=()=>{const d=q.result,r=d.transaction('sessions','readonly').objectStore('sessions').getAll();r.onsuccess=()=>{d.close();resolve(r.result)};r.onerror=()=>{d.close();reject(r.error)}}})");
  check(raw.length===1&&raw[0].id===savedId&&raw[0].pointCount===1,"journal lost under 331");
  served=b;await B.call("Page.reload",{ignoreCache:true});await ready(B);
  const actual=await B.ev("__qaJ.snapshot("+JSON.stringify(savedId)+")");
  check(JSON.stringify(actual)===JSON.stringify(expectedDoc),"journal changed after return");check(await B.ev("state.mapWaypoints.some(p=>p.id==="+JSON.stringify(legacyId)+")&&__tmarFakeGps.watches===0"),"legacy/autostart after return");
 });
 await test('browser without Web Locks fails closed but permits reading existing backup',async()=>{
  const t=await(await fetch('http://127.0.0.1:'+port+'/json/new?about:blank',{method:'PUT'})).json(),C=await connect(t);
  await C.call("Page.addScriptToEvaluateOnNewDocument",{source:"Object.defineProperty(navigator,'locks',{configurable:true,value:undefined})"});
  await C.call("Page.navigate",{url});
  await until(()=>C.ev("document.getElementById('gpsRecorderStatus')?.textContent.includes('GPS_EXCLUSIVE_LOCK_UNAVAILABLE')").catch(()=>false),"missing-lock fallback",45000);
  await click(C,"btnGpsRecorder");check(await C.ev("document.getElementById('gpsStart').disabled&&document.getElementById('gpsArchiveImport').disabled&&__tmarFakeGps.watches===0"),"unsafe missing-lock mutation");
  const result=await C.ev("(async()=>{let captured=null;const original=downloadBlob;downloadBlob=(data)=>{captured=JSON.parse(data)};try{document.getElementById('gpsArchiveBackup').click();for(let i=0;i<100&&!captured;i++)await new Promise(r=>setTimeout(r,20));return captured?.entries?.length||0}finally{downloadBlob=original}})()");
  check(result===1,"read-only backup inaccessible");await closePage(C);
 });
 await test('simultaneous reset reservation is rejected before destructive operation',async()=>{
  await until(()=>idle(B),'peer refresh complete before reset');
  const out=await B.ev("Promise.allSettled([tmarGpsIntegration.beginFullReset(),tmarGpsIntegration.beginFullReset()]).then(x=>x.map(r=>r.status))");check(out.filter(x=>x==="fulfilled").length===1,"double reset "+JSON.stringify(out));check(await locks(B)===1,"reset lock absent");await B.ev("tmarGpsIntegration.resetAborted().then(()=>true)");check(await locks(B)===0,"reset lock remained");
 });
 await test('actual reset tile failure preserves both archives and releases lock',async()=>{
  await B.ev("(async()=>{const f=idbClearAllTilesOrThrow;idbClearAllTilesOrThrow=()=>Promise.reject(Error('QA_TILE_FAILURE'));try{document.getElementById('appFullResetConfirmInput').value='CANCELLA';await performAppFullLocalReset();return true}finally{idbClearAllTilesOrThrow=f}})()");
  check(await locks(B)===0,"failed reset locked");check((await B.ev("__qaJ.list()")).length===1,"failed reset journal erased");check(await B.ev("state.mapWaypoints.some(p=>p.id==="+JSON.stringify(legacyId)+")&&localStorage.getItem(STORAGE_KEY)!==null"),"failed reset legacy erased");
 });
 await test('confirmed full local reset really clears journal and legacy store',async()=>{
  await B.ev("document.getElementById('appFullResetConfirmInput').value='CANCELLA';void performAppFullLocalReset();true").catch(()=>{});
  await until(()=>B.ev("document.readyState==='complete'&&typeof tmarGpsIntegration==='object'&&!document.getElementById('gpsArchiveImport').disabled&&window.__qaJ===undefined").catch(()=>false),"post-reset reload",45000);
  await ready(B);
  check((await B.ev("__qaJ.list()")).length===0&&await B.ev("__qaJ.currentDraft()")===null,"reset journal retained");
  check(await B.ev("state.mapWaypoints.length===0&&__tmarFakeGps.watches===0"),"reset legacy retained or autostart");check(await locks(B)===0,"reset lock retained");
 });
 report.status=report.tests.every(t=>t.pass)&&!report.exceptions.length&&!report.consoleErrors.length?'PASS':'FAIL';

}
main().catch(e=>{report.error=String(e.stack||e).slice(0,1800)}).finally(async()=>{report.finishedAt=new Date().toISOString();report.passed=report.tests.filter(t=>t.pass).length;report.total=9;fs.writeFileSync(path.join(root,'RECOVERY-MAC-R2-RESULTS.json'),JSON.stringify(report,null,2));console.log('RESULT '+JSON.stringify(report));try{const p=pages.find(x=>!x.closed&&x.ws.readyState===1);if(p)await p.call('Browser.close',{},2000).catch(()=>{})}catch{}for(const p of pages)try{p.ws.close()}catch{}if(child&&child.exitCode===null)try{child.kill()}catch{}if(server)server.close();for(let i=0;i<8;i++){try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:1});break}catch{await sleep(250)}}process.exit(report.status==='PASS'?0:2)});
