const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),http=require('node:http'),crypto=require('node:crypto');
const b=fs.readFileSync('gps-integration-local.html'),sha=crypto.createHash('sha256').update(b).digest('hex');
if(sha!=='9f6a8badc605f41af56caf42983da66870da277a5fa4e22a30c227c9f15d909f')throw Error('candidate hash');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'tmar-gis-gecko-')),report={sha,status:'INCOMPLETE',tests:[],engine:'Firefox macOS BiDi',scope:'HUD R2 exact HTML, isolated Firefox, synthetic GPS, resized viewport; not physical touch hardware'};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let browser,server,ws,seq=0;const pending=new Map();
function check(v,m){if(!v)throw Error(m)}
function test(n,v){check(v,n);report.tests.push(n);console.log('PASS '+n)}
async function until(f,t=25000){const end=Date.now()+t;while(Date.now()<end){try{const r=await f();if(r)return r}catch{}await sleep(125)}throw Error('timeout')}
function call(method,params={}){return new Promise((res,rej)=>{let id=++seq;const t=setTimeout(()=>{pending.delete(id);rej(Error(method+' timeout'))},20000);pending.set(id,{res,rej,t});ws.send(JSON.stringify({id,method,params}))})}
async function main(){
 server=http.createServer((req,res)=>{if(req.url==='/gis'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; worker-src blob:; connect-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'",'Cache-Control':'no-store'});res.end(b)}else{res.writeHead(404);res.end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 fs.writeFileSync(path.join(profile,'user.js'),'user_pref("network.proxy.type",1);\nuser_pref("network.proxy.http","127.0.0.1");\nuser_pref("network.proxy.http_port",9);\nuser_pref("network.proxy.ssl","127.0.0.1");\nuser_pref("network.proxy.ssl_port",9);\nuser_pref("network.proxy.no_proxies_on","localhost,127.0.0.1");\n');
 browser=cp.spawn('/Applications/Firefox.app/Contents/MacOS/firefox',['--headless','--no-remote','--profile',profile,'--remote-debugging-port','0','about:blank'],{stdio:['ignore','pipe','pipe']});
 let log='';browser.stdout.on('data',d=>log+=d);browser.stderr.on('data',d=>log+=d);
 const endpoint=await until(()=>log.match(/WebDriver BiDi listening on (ws:\/\/127\.0\.0\.1:\d+)/)?.[1],20000);
 ws=new WebSocket(endpoint+'/session');await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(!p)return;clearTimeout(p.t);pending.delete(m.id);m.type==='error'?p.rej(Error(m.error+' '+m.message)):p.res(m.result)}};
 await call('session.new',{capabilities:{alwaysMatch:{acceptInsecureCerts:false}}});
 const ctx=(await call('browsingContext.getTree',{})).contexts[0].context;
 await call('script.addPreloadScript',{functionDeclaration:"()=>{\n let next=0,watches=0,gets=0,last=null;const active=new Map();\n Object.defineProperty(navigator,'geolocation',{configurable:true,value:{watchPosition(ok,fail,opts){const id=++next;watches++;last=ok;active.set(id,{ok,fail,opts});return id},clearWatch(id){active.delete(id)},getCurrentPosition(ok,fail){gets++;if(fail)fail({code:2})}}});\n window.__tmarFakeGps={get active(){return active.size},get watches(){return watches},get gets(){return gets},emit(p){for(const a of active.values())a.ok(p)},late(p){if(last)last(p)},deny(){for(const a of active.values())a.fail({code:1})}};\n window.confirm=()=>true;\n window.__qaErrors=[];window.addEventListener(\"error\",e=>__qaErrors.push(String(e.message)));window.addEventListener(\"unhandledrejection\",e=>__qaErrors.push(String(e.reason)));window.__qaCompassRequests=0;\n function MockDeviceOrientationEvent(){}\n MockDeviceOrientationEvent.requestPermission=()=>{window.__qaCompassRequests++;return Promise.resolve('granted')};\n Object.defineProperty(window,'DeviceOrientationEvent',{configurable:true,value:MockDeviceOrientationEvent});\n}"});
 await call('browsingContext.navigate',{context:ctx,url:'http://127.0.0.1:'+server.address().port+'/gis',wait:'complete'});
 async function ev(expression){const r=await call('script.evaluate',{expression,target:{context:ctx},awaitPromise:true,resultOwnership:'none'});if(r.type!=='success')throw Error(r.exceptionDetails?.text||'evaluate');return r.result.value}
 await until(()=>ev("document.readyState==='complete'&&typeof APP_BUILD_NUM!=='undefined'&&APP_BUILD_NUM===336&&!document.body.classList.contains('gis-boot')&&document.getElementById('gpsArchiveImport')&&!document.getElementById('gpsArchiveImport').disabled"));
 const source=fs.readFileSync('hud-tests.js','utf8');report.testSha256=crypto.createHash('sha256').update(source).digest('hex');
 if(report.testSha256!=='c07af319f6f5e2a7c3dc700be313eab85a0618f7a256bef2d8296eabf138acd6')throw Error('test source mismatch');
 const run=async expression=>{const raw=await ev('Promise.resolve('+expression+').then(JSON.stringify)');const a=JSON.parse(raw);for(const t of a){test(t.name,t.pass)}};
 await call('browsingContext.setViewport',{context:ctx,viewport:{width:1440,height:900}});
 await sleep(250);
 await ev(source+'\ntrue');
 await run('runDesktopTests()');
 await call('browsingContext.setViewport',{context:ctx,viewport:{width:390,height:844}});
 await sleep(450);
 await run('runMobileTests()');
 for(const [width,height] of [[320,640],[390,844],[768,1024],[844,390]]){
   await call('browsingContext.setViewport',{context:ctx,viewport:{width,height}});
   await sleep(450);await run('checkHudViewport()');
 }
 await call('browsingContext.setViewport',{context:ctx,viewport:{width:390,height:844}});
 await sleep(450);await run('runFinishHudTests()');
 report.errors=JSON.parse(await ev('JSON.stringify(__qaErrors)'));
 check(report.tests.length===16&&report.errors.length===0,'scope or unhandled errors');

 report.status='PASS';
}
main().catch(e=>report.error=String(e.stack||e).slice(0,1500)).finally(()=>{fs.writeFileSync('HUD-FIREFOX-RESULTS.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));try{ws?.close()}catch{}try{browser?.kill()}catch{}server?.close();setTimeout(()=>process.exit(report.status==='PASS'?0:2),200)});
