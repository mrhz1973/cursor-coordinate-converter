'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),http=require('node:http'),crypto=require('node:crypto');
const root=__dirname,profile=fs.mkdtempSync(path.join(os.tmpdir(),'tmar-gps-journal-qa-')),out=path.join(root,'RESULTS.json');
const report={status:'INCOMPLETE',startedAt:new Date().toISOString(),tests:[],exceptions:[],unexpectedRequests:[],scope:'native IndexedDB in fresh isolated Edge profile; loopback origin only, synthetic GPS points; no GIS runtime or personal browser profile'};
let child,ws,server,seq=0,pending=new Map();
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function call(method,params={},timeout=15000){return new Promise((resolve,reject)=>{const id=++seq,timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout '+method))},timeout);pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}));})}
async function evalJS(expression,timeout=120000){const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,timeout},timeout+5000);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
async function main(){
 const code=fs.readFileSync(path.join(root,'gps-journal.js'),'utf8'),tests=fs.readFileSync(path.join(root,'gps-journal.browser-tests.js'),'utf8');
 report.sourceSha256=crypto.createHash('sha256').update(code).digest('hex');
 report.testSha256=crypto.createHash('sha256').update(tests).digest('hex');
 const html='<!doctype html><meta charset="utf-8"><title>TMAR journal synthetic QA</title><script>'+code+'\n'+tests+'</script>';
 server=http.createServer((req,res)=>{if(req.url==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; connect-src 'none'; img-src 'none'"});res.end(html)}else{res.writeHead(404);res.end()}});
 await new Promise((r,j)=>{server.on('error',j);server.listen(0,'127.0.0.1',r)});
 const url='http://127.0.0.1:'+server.address().port+'/';
 child=cp.spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',['--headless=new','--user-data-dir='+profile,'--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--no-first-run','--no-default-browser-check','--disable-extensions','--disable-background-networking','--disable-component-update','--disable-sync','--disable-default-apps','--disable-features=MediaRouter','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1','about:blank'],{stdio:'ignore',windowsHide:true});
 let port;for(let i=0;i<100;i++){try{port=Number(fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/)[0]);if(port)break}catch{}await sleep(200)}
 if(!port)throw Error('DevTools unavailable');
 const list=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json(),page=list.find(x=>x.type==='page'&&x.url==='about:blank');if(!page)throw Error('fresh target missing');
 ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}return}
  const p=m.params||{};
  if(m.method==='Fetch.requestPaused'){const allowed=p.request.url===url&&p.resourceType==='Document';if(!allowed&&p.request.url!==url+'favicon.ico')report.unexpectedRequests.push(p.request.url);call(allowed?'Fetch.continueRequest':'Fetch.failRequest',allowed?{requestId:p.requestId}:{requestId:p.requestId,errorReason:'BlockedByClient'}).catch(()=>{});}
  if(m.method==='Runtime.consoleAPICalled'){const msg=p.args?.[0]?.value;if(typeof msg==='string'&&msg.startsWith('TEST_PASS '))console.log(msg);}
  if(m.method==='Runtime.exceptionThrown')report.exceptions.push((p.exceptionDetails.exception?.description||p.exceptionDetails.text).slice(0,500));
 };
 await call('Page.enable');await call('Runtime.enable');await call('Network.enable');await call('Network.setCacheDisabled',{cacheDisabled:true});await call('Fetch.enable',{patterns:['Stylesheet','Image','Media','Font','Script','XHR','Fetch','Other'].map(resourceType=>({urlPattern:'*',resourceType,requestStage:'Request'}))});
 const nav=await call('Page.navigate',{url});if(nav.errorText)throw Error('navigation: '+nav.errorText);
 async function ready(){for(let i=0;i<60;i++){try{if(await evalJS("document.readyState==='complete'&&typeof runJournalTests==='function'",2000))return}catch{}await sleep(200)}throw Error('fixture readiness failed: '+JSON.stringify(await evalJS("({url:location.href,ready:document.readyState,journal:typeof createGpsJournal,tests:typeof runJournalTests,title:document.title})",2000)))}
 await ready();report.browser=await evalJS('navigator.userAgent');
 const result=await evalJS('runJournalTests()',120000);report.tests=result.tests;report.longRecording={points:result.largeCount,seconds:28800};
 await call('Page.reload',{ignoreCache:true});await ready();
 report.tests.push(await evalJS('checkAfterReload('+JSON.stringify(result)+')',60000));
 const imp=await evalJS('runImportedTrackTests()',180000);report.tests.push(...imp.tests);report.importedPoints=imp.points;
 await call('Page.reload',{ignoreCache:true});await ready();
 report.tests.push(await evalJS('checkImportedAfterReload('+JSON.stringify(imp.expected)+')',120000));
 report.passed=report.tests.filter(t=>t.pass).length;report.total=report.tests.length;
 report.status=report.passed===report.total&&!report.exceptions.length&&!report.unexpectedRequests.length?'PASS':'FAIL';
}
main().catch(e=>{report.error=String(e.stack||e).slice(0,1200)}).finally(async()=>{report.finishedAt=new Date().toISOString();fs.writeFileSync(out,JSON.stringify(report,null,2));console.log('RESULT',JSON.stringify(report));try{if(ws&&ws.readyState===1){await call('Browser.close',{},2000).catch(()=>{});ws.close()}}catch{}if(child&&child.exitCode===null){try{child.kill()}catch{}}if(server)server.close();for(let i=0;i<8;i++){try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:1});break}catch{await sleep(250)}}process.exit(report.status==='PASS'?0:2)});
