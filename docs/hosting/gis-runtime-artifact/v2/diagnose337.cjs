'use strict';
// Disposable Edge. Synthetic truncation and full control by default.
// --private-get adds one GET on the existing private GIS address, never a personal profile.
// No response bodies, paths from user sessions, coordinates or request headers are logged.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const cp = require('node:child_process');
const {createHash} = require('node:crypto');
const {once} = require('node:events');
const {setTimeout: delay} = require('node:timers/promises');
const live=process.argv[2]==='--private-get';
assert.ok(process.argv.length===2||(live&&process.argv.length===3));
const hostname='ionos-n8n-new.tailc01234.ts.net';
const source='02b5a7b80305057300b66047eaa940a59127281e';
const sha=b=>createHash('sha256').update(b).digest('hex');
const html=cp.execFileSync('git',['--no-lazy-fetch','show',source+':coordinate_converter Claude.html'],
  {maxBuffer:16*1024*1024,windowsHide:true});
assert.equal(sha(html),'40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960');
const scriptHashes=[...html.toString('utf8').matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>sha(m[1]));
assert.equal(scriptHashes.length,4);
const result={source,platform:process.platform,started:new Date(),tests:[],status:'INCOMPLETE'};
const edge=process.platform==='darwin'?'/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge':
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'gis-boot-'));
const pending=new Map();
let child,ws,session,next=0,active,step,networkId,url,fixture,problem;
function call(method,params={},sessionId=session){
  const id=++next;
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout '+method))},18000);
    pending.set(id,{resolve,reject,timer,method});
    ws.send(JSON.stringify({method,params,id,sessionId:sessionId??undefined}));
  });
}

async function route(p){
  const requestId=p.requestId;
  if(!active||p.request.method!=='GET'||p.request.url!==url||networkId||p.resourceType!=='Document'){
    if(active)active.blocked++;
    return call('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'});
  }
  assert.ok(p.networkId);
  networkId=p.networkId;
  if(!fixture){
    assert.ok(live && url==='https://'+hostname+'/gis');
    return call('Fetch.continueRequest',{requestId});
  }
  return call('Fetch.fulfillRequest',{requestId,responseCode:200,body:fixture.toString('base64'),
    responseHeaders:[{name:'Content-Type',value:'text/html; charset=utf-8'},{name:'Cache-Control',value:'no-store'}]});
}
function handle(event){
  const m=JSON.parse(event.data);
  if(m.id){
    const p=pending.get(m.id);
    if(!p)return;
    pending.delete(m.id);clearTimeout(p.timer);
    if(m.error)p.reject(Error(p.method+' '+m.error.code));else p.resolve(m.result);
    return;
  }
  if(!session||m.sessionId!==session)return;
  const p=m.params;
  if(m.method==='Fetch.requestPaused')route(p).catch(e=>{problem=e});
  if(!active)return;
  if(m.method==='Runtime.exceptionThrown')active.exceptions++;
  if(!networkId||p.requestId!==networkId)return;
  if(m.method==='Network.responseReceived'){
    const r=p.response;
    active.http=r.status;
    if(!fixture){
      active.protocol=r.protocol;active.security=r.securityState;
      active.encoding=Object.entries(r.headers).find(([k])=>k.toLowerCase()==='content-encoding')?.[1]||'identity';
    }
  }
  if(m.method==='Network.dataReceived')active.decoded+=p.dataLength;
  if(m.method==='Network.loadingFailed')active.failed=p.errorText.slice(0,65);
  if(m.method==='Network.loadingFinished')active.finished=true;
}
async function evaluate(expression){
  const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(r.exceptionDetails)throw Error('page evaluation '+step);
  return r.result.value;
}
async function start(){
  child=cp.spawn(edge,['--headless=new','--user-data-dir='+profile,'--remote-debugging-port=0',
    '--remote-debugging-address=127.0.0.1','--no-first-run','--no-default-browser-check',
    '--disable-background-networking','--disable-sync','--disable-extensions','--disable-component-update',
    '--disable-default-apps','--disable-features=MediaRouter','--no-proxy-server',
    '--host-resolver-rules=MAP * ~NOTFOUND'+(live?', EXCLUDE '+hostname:''),'about:blank'],{stdio:'ignore',windowsHide:true});
  let parts;
  for(let n=0;n<100;n++){
    try{parts=fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/);if(parts[1])break}catch{}
    await delay(100);
  }
  assert.match(parts[0],/^\d+$/);assert.match(parts[1],/^\/devtools\/browser\/[0-9a-f-]+$/);
  ws=new WebSocket('ws://127.0.0.1:'+parts[0]+parts[1]);await once(ws,'open');
  ws.addEventListener('message',handle);
  result.browser=(await call('Browser.getVersion')).product;
}
async function attach(){
  const {browserContextId}=await call('Target.createBrowserContext',{},null);
  const {targetId}=await call('Target.createTarget',{url:'about:blank',browserContextId},null);
  session=(await call('Target.attachToTarget',{targetId,flatten:true},null)).sessionId;
  await call('Page.enable');await call('Runtime.enable');
  await call('Network.enable',{maxTotalBufferSize:40000000,maxResourceBufferSize:18000000});
  await call('Network.setCacheDisabled',{cacheDisabled:true});
  await call('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]});
  await call('Browser.setPermission',{permission:{name:'geolocation'},setting:'denied',browserContextId},null);
  await call('Page.addScriptToEvaluateOnNewDocument',{source:
    "window.gpsCalls=0;Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition(){gpsCalls++},"+
    "watchPosition(){gpsCalls++;return 0},clearWatch(){}}});"+
    "for(const n of ['DeviceOrientationEvent','DeviceMotionEvent'])Object.defineProperty(window,n,{value:undefined})"});
  await call('Emulation.setDeviceMetricsOverride',{width:2019,height:1363,deviceScaleFactor:1,mobile:false});
  return browserContextId;
}
function state(){
  const b=document.body,m=document.getElementById('gisMapMount'),foot=document.getElementById('appBuildFooter');
  if(!m||!foot||document.readyState!=='complete')return null;
  const h=document.querySelector('body > header'),nav=performance.getEntriesByType('navigation')[0];
  return {boot:b.classList.contains('gis-boot'),mode:b.classList.contains('gis-mode'),
    header:getComputedStyle(h).visibility,background:getComputedStyle(m).backgroundColor,
    visible:m.clientWidth>0&&m.clientHeight>0&&getComputedStyle(m).visibility==='visible',
    mountHidden:m.hidden,footerBuild:Number(foot.textContent.match(/build\s+(\d+)/i)?.[1]||0),
    scripts:document.scripts.length,gpsCalls:window.gpsCalls,responseEndMs:Math.round(nav.responseEnd),
    domReadyMs:Math.round(nav.domContentLoadedEventEnd)};
}
async function probe(name,length){
  step=name;
  const ctx=await attach();
  networkId=null;fixture=length?html.subarray(0,length):null;
  url=fixture?'https://tmar-boot.invalid/gis':'https://'+hostname+'/gis';
  active={name,blocked:0,exceptions:0,decoded:0,finished:false};
  result.tests.push(active);
  const end=Date.now()+26000;
  const nav=await call('Page.navigate',{url});
  if(nav.errorText)active.navigationError=nav.errorText.slice(0,65);
  do{
    await delay(100);
    if(problem)throw problem;
    if(active.finished||active.failed){
      active.state=await evaluate('('+state.toString()+')()');
      if(active.state||active.failed)break;
    }else if(active.navigationError)break;
  }while(Date.now()<end);
  if(fixture)active.inputSha256=sha(fixture);
  if(active.state&&active.state.scripts===4){
    const hashes=await evaluate("Promise.all([...document.scripts].map(async s=>"+
      "Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s.textContent))),"+
      "x=>x.toString(16).padStart(2,'0')).join('')))");
    active.scriptsMatch=hashes.length===4&&hashes.every((v,i)=>v===scriptHashes[i]);
  }
  if(active.state){
    await delay(550);
    active.state=await evaluate('('+state.toString()+')()');
  }
  const a=active,f=a.state;
  const ok=a.finished&&!a.failed&&a.http===200&&a.decoded===(fixture||html).length&&
    f&&f.gpsCalls===0&&(length&&length<html.length||a.scriptsMatch&&a.exceptions===0);
  a.blueBoot=!!(f&&f.boot&&!f.mode&&f.visible&&f.header==='hidden'&&f.footerBuild===95);
  a.ready=!!(f&&f.mode&&!f.boot&&f.visible&&!f.mountHidden&&f.footerBuild===337);
  session=null;active=null;
  await call('Target.disposeBrowserContext',{browserContextId:ctx},null);
  if(fixture)assert.ok(ok&&(length<html.length?a.blueBoot:a.ready),'controlled observation mismatch');
  else if(!ok||a.security!=='secure'||!a.ready)result.status='LIVE_FINDING';
}
async function stopProcess(){
  if(child && child.exitCode===null){
    const done=once(child,'exit');
    if(ws?.readyState===1)await call('Browser.close',{},null).catch(()=>{});
    await Promise.race([done,delay(2000)]);
    if(child.exitCode===null)child.kill();
    await Promise.race([done,delay(1800)]);
    assert.ok(child.exitCode!==null||child.signalCode);
  }
  ws?.close();
}
async function finish(){
  await stopProcess();
  assert.equal(path.dirname(profile),path.resolve(os.tmpdir()));
  assert.match(path.basename(profile),/^gis-boot-[A-Za-z0-9]+$/);
  fs.rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:250});
  result.profileRemoved=!fs.existsSync(profile);
}
(async()=>{
  try{
    step='start';await start();
    for(const n of [5444412,8274492])await probe('synthetic-prefix-'+n,n);
    await probe('complete-control',html.length);
    if(live)await probe('private-get',null);
    if(result.status==='INCOMPLETE')result.status='PASS_SCOPED';
  }catch(e){result.reason=step+' '+String(e.message).slice(0,90);result.status='INCOMPLETE'}
  finally{
    try{await finish()}catch{result.status='INCOMPLETE';result.profileRemoved=false}
    result.ended=new Date();
    if(result.status!=='PASS_SCOPED')process.exitCode=1;
    console.log(JSON.stringify(result));
  }
})();
