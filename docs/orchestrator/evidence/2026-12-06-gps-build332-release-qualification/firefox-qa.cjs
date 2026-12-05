const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),http=require('node:http'),crypto=require('node:crypto');
const b=fs.readFileSync('build332.html'),sha=crypto.createHash('sha256').update(b).digest('hex');
if(sha!=='150753ccfa2f4cf19268a5ffc5208feedca52825b713e0c9f568b2f046b64938')throw Error('candidate hash');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'tmar-gis-gecko-')),report={sha,status:'INCOMPLETE',tests:[],engine:'Firefox macOS BiDi',scope:'isolated profile, CSP, synthetic GPS'};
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
 await call('script.addPreloadScript',{functionDeclaration:"()=>{let active=null;let watches=0;Object.defineProperty(navigator,'geolocation',{configurable:true,value:{watchPosition(ok){watches++;active=ok;return 1},clearWatch(){active=null},getCurrentPosition(){throw Error('unexpected geolocation')}}});window.__qaGps={get watches(){return watches},get active(){return !!active},emit(p){active?.(p)}};window.__qaErrors=[];window.addEventListener('error',e=>__qaErrors.push(String(e.message)));window.addEventListener('unhandledrejection',e=>__qaErrors.push(String(e.reason)));}"});
 await call('browsingContext.navigate',{context:ctx,url:'http://127.0.0.1:'+server.address().port+'/gis',wait:'complete'});
 async function ev(expression){const r=await call('script.evaluate',{expression,target:{context:ctx},awaitPromise:true,resultOwnership:'none'});if(r.type!=='success')throw Error(r.exceptionDetails?.text||'evaluate');return r.result.value}
 await until(()=>ev("document.readyState==='complete' && typeof APP_BUILD_NUM!=='undefined' && APP_BUILD_NUM===332 && typeof tmarGpsIntegration==='object' && !document.body.classList.contains('gis-boot') && !!document.getElementById('gpsArchiveImport')"));
 await sleep(800);
 test('HTML boot Build332',await ev("APP_BUILD_NUM===332"));
 test('no implicit GPS',await ev("__qaGps.watches===0"));
 const supported=await ev("typeof navigator.locks?.request==='function'");report.webLocks=supported;
 test('REC open, nonmodal, no implicit GPS',await ev("document.getElementById('btnGpsRecorder').click();document.getElementById('gpsRecorderDialog').open&&!document.getElementById('gpsRecorderDialog').matches(':modal')&&__qaGps.watches===0"));
 if(supported){
 await until(()=>ev("!document.getElementById('gpsStart').disabled"));
 await ev("state.forceOffline=true;state.opsecStrict=true;updateNetStatus();document.getElementById('gpsStart').click();true");
 await until(()=>ev("__qaGps.active"));
 test('explicit start one watcher',await ev("__qaGps.watches===1"));
 await ev("__qaGps.emit({timestamp:Date.now(),coords:{latitude:0.01,longitude:0.02,accuracy:4,altitude:12,altitudeAccuracy:2,speed:1,heading:30}});true");
 await until(()=>ev("(async()=>{let j=createGpsJournal(window);await j.open();return (await j.currentDraft())?.pointCount===1})()"));
 await ev("document.getElementById('gpsRecorderCloseBtn').click();true");
 await until(()=>ev("(async()=>{let j=createGpsJournal(window);await j.open();return !__qaGps.active&&(await j.currentDraft())?.status==='paused'})()"));
 test('close pauses and preserves sample',true);
 }else{test('no Web Locks fails closed',await ev("document.getElementById('gpsStart').disabled&&document.getElementById('gpsArchiveImport').disabled&&__qaGps.watches===0"))}
 test('no unhandled JS errors',await ev("__qaErrors.length===0"));
 report.status='PASS';
}
main().catch(e=>report.error=String(e.stack||e).slice(0,1500)).finally(()=>{fs.writeFileSync('FIREFOX-RESULTS.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));try{ws?.close()}catch{}try{browser?.kill()}catch{}server?.close();setTimeout(()=>process.exit(report.status==='PASS'?0:2),200)});
