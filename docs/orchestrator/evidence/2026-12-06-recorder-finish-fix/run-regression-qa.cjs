'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),http=require('node:http'),crypto=require('node:crypto');
const root=__dirname,profile=fs.mkdtempSync(path.join(os.tmpdir(),'tmar-gps-integrated-qa-')),report={status:'INCOMPLETE',startedAt:new Date().toISOString(),scope:'FIX4 REC rework local; Edge isolated loopback, synthetic GPS and compass, secondary network blocked, mobile emulation',tests:[],exceptions:[],consoleErrors:[],blockedSecondary:0};
let server,child,ws,seq=0;const pending=new Map(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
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
 const source=fs.readFileSync(path.join(root,'integration-browser-tests-r2.js'),'utf8');report.testSha256=crypto.createHash('sha256').update(source).digest('hex');
 server=http.createServer((req,res)=>{if(req.url==='/gis'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; worker-src blob:; connect-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'"});res.end(b)}else{res.writeHead(404);res.end()}});
 await new Promise((r,j)=>{server.on('error',j);server.listen(0,'127.0.0.1',r)});
 const url='http://127.0.0.1:'+server.address().port+'/gis';
 child=cp.spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',['--headless=new','--user-data-dir='+profile,'--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--no-first-run','--no-default-browser-check','--disable-extensions','--disable-background-networking','--disable-component-update','--disable-sync','--disable-default-apps','--disable-features=MediaRouter','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1','--window-size=1440,900','about:blank'],{stdio:'ignore',windowsHide:true});
 let port;for(let i=0;i<120;i++){try{port=Number(fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/)[0]);if(port)break}catch{}await sleep(200)}if(!port)throw Error('DevTools unavailable');
 const page=(await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.type==='page'&&x.url==='about:blank');if(!page)throw Error('fresh page absent');
 ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}return}const p=m.params||{};
 if(m.method==='Fetch.requestPaused'){const allowed=/^(data:|blob:)/.test(p.request.url);if(!allowed)report.blockedSecondary++;call(allowed?'Fetch.continueRequest':'Fetch.failRequest',allowed?{requestId:p.requestId}:{requestId:p.requestId,errorReason:'BlockedByClient'}).catch(()=>{})}
 if(m.method==='Runtime.consoleAPICalled'){const s=p.args?.[0]?.value;if(typeof s==='string'&&s.startsWith('TEST_PASS ')){const name=s.slice(10);report.tests.push({name,pass:true});console.log(s)}else if(p.type==='error')report.consoleErrors.push((p.args||[]).map(a=>a.value??a.description??'').join(' ').slice(0,300))}
 if(m.method==='Runtime.exceptionThrown')report.exceptions.push((p.exceptionDetails.exception?.description||p.exceptionDetails.text).slice(0,500))};
 await call('Page.enable');await call('Runtime.enable');await call('Network.enable');await call('Network.setCacheDisabled',{cacheDisabled:true});await call('Network.setBypassServiceWorker',{bypass:true});
 await call('Fetch.enable',{patterns:['Stylesheet','Image','Media','Font','Script','XHR','Fetch','Other'].map(resourceType=>({urlPattern:'*',resourceType,requestStage:'Request'}))});
 await call('Page.addScriptToEvaluateOnNewDocument',{source:fixture});
 const nav=await call('Page.navigate',{url});if(nav.errorText)throw Error(nav.errorText);
 async function ready(){for(let i=0;i<120;i++){try{if(await ev("document.readyState==='complete' && typeof tmarGpsIntegration==='object' && !document.documentElement.classList.contains('gis-boot') && !document.body.classList.contains('gis-boot') && document.getElementById('gpsArchiveImport')&&!document.getElementById('gpsArchiveImport').disabled",2000))return}catch{}await sleep(250)}throw Error('GIS readiness: '+JSON.stringify(await ev("({title:document.title,body:document.body.className,status:document.getElementById('gpsArchiveStatus')?.textContent,ready:document.readyState})",2000)))}
 await ready();report.browser=await ev('navigator.userAgent');console.log('INTEGRATED_READY');
 await ev(source+'\ntrue',10000);
 const r=await ev('runIntegrationTests()',240000);report.tests=r.tests;report.points=r.points;
 await call('Page.reload',{ignoreCache:true});await ready();await ev(source+'\ntrue',10000);
 report.tests.push(await ev('checkIntegrationReload('+JSON.stringify(r.expected)+')',120000));
 await call('Page.bringToFront');
 await ev("document.getElementById('btnGpsRecorder').click();true");await sleep(300);
 for(const side of ['left','right','top']){
   const q=await ev("(()=>{const d=document.getElementById('gpsRecorderDialog'),r=d.getBoundingClientRect(),h=document.getElementById('gpsRecorderTitle').getBoundingClientRect(),o=gpsRecorderPanelOpts(),m=document.getElementById('miniMap').getBoundingClientRect(),L=Math.max(o.pad,m.left),R=Math.min(innerWidth-o.pad,m.right),T=Math.max(o.pad,gisPanelSafeTop(o),m.top),x="+JSON.stringify(side)+"==='left'?L:"+JSON.stringify(side)+"==='right'?R-r.width:(L+R-r.width)/2,y="+JSON.stringify(side)+"==='top'?T:Math.min(innerHeight-r.height-o.pad,T+80);return {x:h.x+h.width/2,y:h.y+h.height/2,dx:x-r.left,dy:y-r.top}})()");
   await call('Input.dispatchMouseEvent',{type:'mousePressed',x:q.x,y:q.y,button:'left',buttons:1,clickCount:1});
   await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:q.x+q.dx,y:q.y+q.dy,button:'none',buttons:1});
   await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:q.x+q.dx,y:q.y+q.dy,button:'left',buttons:0,clickCount:1});
   const observed=await ev("(async()=>{const j=createGpsJournal(window);await j.open();try{for(let i=0;i<100;i++){const v=await j.readRecorderSettings();if(v?.present.dock==="+JSON.stringify(side)+"){const r=document.getElementById('gpsRecorderDialog').getBoundingClientRect(),o=gpsRecorderPanelOpts(),m=document.getElementById('miniMap').getBoundingClientRect(),L=Math.max(o.pad,m.left),R=Math.min(innerWidth-o.pad,m.right),T=Math.max(o.pad,gisPanelSafeTop(o),m.top);return {dock:v.present.dock,error:"+JSON.stringify(side)+"==='left'?Math.abs(r.left-L):"+JSON.stringify(side)+"==='right'?Math.abs(r.right-R):Math.abs(r.top-T)}}await new Promise(r=>setTimeout(r,25))}return null}finally{j.close()}})()");
   if(!observed||observed.error>3)throw Error('magnetic dock '+side+' '+JSON.stringify(observed));
   report.tests.push({name:'real pointer drag snaps '+side+' edge',pass:true});console.log('TEST_PASS real pointer drag snaps '+side);
 }
 await ev("document.getElementById('btnGpsRecorder').click();true");
 for(const [width,height] of [[390,844],[320,640],[844,390]]){
   await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});
   await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
   await sleep(500);
   const m=await ev('checkBuildLabelViewport()',10000);report.tests.push(m);console.log('TEST_PASS '+m.name);
 }
 report.passed=report.tests.filter(t=>t.pass).length;report.total=report.tests.length;
 report.status=report.passed===report.total&&!report.exceptions.length&&!report.consoleErrors.some(x=>x.startsWith('GPS_OVERLAY'))?'PASS':'FAIL';
}
main().catch(e=>{report.error=String(e.stack||e).slice(0,2000);report.passed=report.tests.filter(t=>t.pass).length;report.total=report.tests.length}).finally(async()=>{report.finishedAt=new Date().toISOString();fs.writeFileSync(path.join(root,'REGRESSION-RESULTS.json'),JSON.stringify(report,null,2));console.log('RESULT '+JSON.stringify(report));try{if(ws&&ws.readyState===1){await call('Browser.close',{},2000).catch(()=>{});ws.close()}}catch{}if(child&&child.exitCode===null)try{child.kill()}catch{}if(server)server.close();for(let i=0;i<8;i++){try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:1});break}catch{await sleep(250)}}process.exit(report.status==='PASS'?0:2)});
