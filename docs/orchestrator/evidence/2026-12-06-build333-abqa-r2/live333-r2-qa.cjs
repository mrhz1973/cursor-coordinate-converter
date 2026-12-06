const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
let url='https://ionos-n8n-new.tailc01234.ts.net/gis?v=e52aaa14',server;const profile=fs.mkdtempSync(path.join(os.tmpdir(),'tmar-gis-live332-'));
const sha='e52aaa14c366621a5f37a3edd8bca9674e3e364e7bedb38f393b7a8a8abc3161';
const body=fs.readFileSync('build333-release.html');if(crypto.createHash('sha256').update(body).digest('hex')!==sha)throw Error('SHA mismatch');
const report={scope:'LIVE HTTPS Build333; isolated profile; synthetic raster/GPS; secondary requests intercepted',url,sha,tests:[],exceptions:[],consoleErrors:[],blockedSecondary:0,status:'INCOMPLETE',startedAt:new Date().toISOString()};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let browser,ws,seq=0;const pending=new Map();
function call(method,params={},ms=30000){return new Promise((resolve,reject)=>{const id=++seq,t=setTimeout(()=>{pending.delete(id);reject(Error(method+' timeout'))},ms);pending.set(id,{resolve,reject,t});ws.send(JSON.stringify({id,method,params}))})}
async function ev(expression,ms=30000){const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true,timeout:ms},ms+5000);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
async function until(fn,label,ms=45000){const end=Date.now()+ms;while(Date.now()<end){try{const x=await fn();if(x)return x}catch{}await sleep(150)}throw Error('TIMEOUT '+label)}
async function test(name,fn){if(!await fn())throw Error(name);report.tests.push(name);console.log('PASS '+name)}
const fixture="(()=>{let next=0,watches=0,last=null;const active=new Map();Object.defineProperty(navigator,'geolocation',{configurable:true,value:{watchPosition(ok,fail){const id=++next;watches++;last=ok;active.set(id,{ok,fail});return id},clearWatch(id){active.delete(id)},getCurrentPosition(ok,fail){if(fail)fail({code:2})}}});window.__qaGps={get active(){return active.size},get watches(){return watches},emit(p){for(const x of active.values())x.ok(p)},late(p){last?.(p)}};window.confirm=()=>true;})();";
async function main(){
 browser=cp.spawn('/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',['--headless=new','--user-data-dir='+profile,'--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--no-first-run','--no-default-browser-check','--disable-extensions','--disable-background-networking','--disable-component-update','--disable-sync','--disable-default-apps','--disable-features=MediaRouter','--window-size=1440,900','about:blank'],{stdio:'ignore'});
 const port=await until(()=>{try{return Number(fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/)[0])}catch{return false}},'CDP port',15000);
 const page=await until(async()=>{const r=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();return r.find(p=>p.type==='page'&&p.url==='about:blank')},'page');
 ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(!p)return;clearTimeout(p.t);pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);return}const p=m.params||{};
 if(m.method==='Fetch.requestPaused'){const allowed=p.resourceType==='Document'&&p.request.url===url||/^(data:|blob:)/.test(p.request.url);if(!allowed)report.blockedSecondary++;call(allowed?'Fetch.continueRequest':'Fetch.failRequest',allowed?{requestId:p.requestId}:{requestId:p.requestId,errorReason:'BlockedByClient'}).catch(()=>{});}
 if(m.method==='Network.responseReceived'&&p.type==='Document'&&p.response.url===url){report.httpStatus=p.response.status;report.documentRequestId=p.requestId;report.docHeaders=Object.fromEntries(Object.entries(p.response.headers||{}).filter(([k])=>['content-type','content-length','content-encoding','last-modified','server'].includes(k.toLowerCase())));console.log('DOCUMENT_RESPONSE '+JSON.stringify({status:report.httpStatus,headers:report.docHeaders}));}
 if(m.method==='Network.dataReceived'&&p.requestId===report.documentRequestId){report.decodedBytes=(report.decodedBytes||0)+p.dataLength;report.encodedBytes=(report.encodedBytes||0)+p.encodedDataLength;}
 if(m.method==='Network.loadingFinished'&&p.requestId===report.documentRequestId){report.documentFinished=true;report.totalEncodedBytes=p.encodedDataLength;console.log('DOCUMENT_FINISHED '+JSON.stringify({decoded:report.decodedBytes,encoded:p.encodedDataLength}));}
 if(m.method==='Network.loadingFailed'&&p.requestId===report.documentRequestId){report.documentFailed={error:p.errorText,canceled:p.canceled};console.log('DOCUMENT_FAILED '+JSON.stringify(report.documentFailed));}
 if(m.method==='Runtime.exceptionThrown')report.exceptions.push((p.exceptionDetails.exception?.description||p.exceptionDetails.text).slice(0,500));
 if(m.method==='Runtime.consoleAPICalled'&&p.type==='error')report.consoleErrors.push((p.args||[]).map(a=>a.value??a.description??'').join(' ').slice(0,350));
 };
 await call('Page.enable');await call('Runtime.enable');await call('Network.enable',{maxTotalBufferSize:33554432,maxResourceBufferSize:16777216});await call('Network.setCacheDisabled',{cacheDisabled:true});await call('Network.setBypassServiceWorker',{bypass:true});
 await call('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]});
 await call('Page.addScriptToEvaluateOnNewDocument',{source:fixture});
 const nav=await call('Page.navigate',{url},60000);if(nav.errorText)throw Error(nav.errorText);
 const started=Date.now();let nextLog=0;
 while(true){
   try{
     report.readiness=await ev("(()=>{const d=document.getElementById('gpsArchiveImport');return {state:document.readyState,build:typeof APP_BUILD_NUM==='undefined'?null:APP_BUILD_NUM,boot:document.body?.classList.contains('gis-boot'),gps:typeof tmarGpsIntegration,importDisabled:d?d.disabled:null,secure:isSecureContext,locks:typeof navigator.locks?.request,htmlLength:document.documentElement?.outerHTML.length||0}})()",2500);
   }catch(e){report.readinessError=String(e).slice(0,200)}
   if(Date.now()>=nextLog){console.log('READINESS '+JSON.stringify({seconds:Math.round((Date.now()-started)/1000),bytes:report.decodedBytes||0,finished:!!report.documentFinished,dom:report.readiness}));nextLog=Date.now()+8000;}
   const r=report.readiness;
   if(r?.state==='complete'&&r.build===333&&!r.boot&&r.gps==='object'&&r.importDisabled===false)break;
   if(report.documentFailed||Date.now()-started>=125000)throw Error('TIMEOUT live readiness diagnostic '+JSON.stringify(report.readiness));
   await sleep(500);
 }
 if(report.documentFinished){
   const r=await call('Network.getResponseBody',{requestId:report.documentRequestId},30000);
   const actual=Buffer.from(r.body,r.base64Encoded?'base64':'utf8');
   report.liveBodyBytes=actual.length;report.liveBodySha=crypto.createHash('sha256').update(actual).digest('hex');
   if(report.liveBodySha!==sha)throw Error('LIVE response SHA mismatch '+report.liveBodySha);
   console.log('LIVE_RESPONSE_BYTES_SHA_PASS '+actual.length);
 }else throw Error('LIVE document not fully received');
 report.browser=await ev('navigator.userAgent');
 if(report.httpStatus!==200)throw Error("LIVE HTTP status "+report.httpStatus);
 await test('LIVE exact build marker',()=>ev("APP_BUILD_NUM===333&&APP_BUILD_ID==='GPS-TRACK-RECORDING-A-FIX1'"));
 await test('REC gear and minimize controls',()=>ev("(()=>{const $=id=>document.getElementById(id);$('btnGpsRecorder').click();$('gpsRecorderConfigBtn').click();const ok=!$('gpsRecorderSettings').hidden&&!$('gpsRecorderCloseBtn')&&__qaGps.watches===0;$('gpsRecorderConfigBtn').click();$('gpsRecorderMinBtn').click();return ok&&!$('gpsRecorderDialog').open})()"));
 const evaluate=fn=>ev('('+fn.toString()+')()');
 await evaluate(async()=>{
   state.forceOffline=true;state.opsecStrict=true;state.mapLayer="osm";
   for(const k of ["showSeamarks","showHillshadeOverlay","showWaymarkedHiking","showStravaRunHeatmap","showSonarChart"])state[k]=false;
   state.viewCenter={lat:0,lon:0};state.mapZoom=12;
   window.__zoomFixture={delays:{},miss:{},reads:0,blobs:{}};
   for(const [z,color] of [[11,"#8953d0"],[12,"#27964e"],[13,"#497acc"],[14,"#b55832"]]){
     const c=document.createElement("canvas");c.width=c.height=256;const x=c.getContext("2d");x.fillStyle=color;x.fillRect(0,0,256,256);
     __zoomFixture.blobs[z]=await new Promise(r=>c.toBlob(r,"image/png"));
   }
   getTileBlobByKey=async function(key){
     const z=Number(key.split(":")[1]?.split("/")[0]);__zoomFixture.reads++;
     const delay=__zoomFixture.delays[z]||0,missing=!!__zoomFixture.miss[z],blob=__zoomFixture.blobs[z];
     if(delay)await new Promise(r=>setTimeout(r,delay));
     return missing?null:blob||__zoomFixture.blobs[12];
   };
   renderTileMap(0,0,12);return true;
 });
 const readyTiles=()=>evaluate(()=>{const root=document.getElementById("miniMap"),a=[...root.querySelectorAll(".tile-layer > .tile-wrap > img.tile[data-layer]")];return a.length>0&&a.every(x=>x.complete&&x.naturalWidth>0)});
 const underlay=()=>evaluate(()=>{const root=document.getElementById("miniMap"),scene=root._gisZoomRasterScene,c=scene?.plane;if(!c)return null;const ctx=c.getContext("2d"),coords=[[.5,.5],[.1,.1],[.9,.1],[.1,.9],[.9,.9]];return {zoom:scene.zoom,atlas:scene.atlas.size,w:c.width,h:c.height,rects:scene.rects.length,pixels:coords.map(([x,y])=>Array.from(ctx.getImageData(Math.floor(c.width*x),Math.floor(c.height*y),1,1).data)),fading:scene.records.filter(r=>r.covered).length}});
 const settled=()=>evaluate(()=>{const s=document.getElementById("miniMap")._gisZoomRasterScene;return !s?.plane});
 const zoom=async z=>{await ev("renderTileMap(0,0,"+z+");true")};
 const setDelay=async(z,ms)=>ev("__zoomFixture.delays["+z+"]="+ms+";true");
 const setMiss=async(z,on)=>ev("__zoomFixture.miss["+z+"]="+on+";true");
 const zoomButton=async d=>{await ev("document.querySelector('.tz-btn[data-zdelta=\""+d+"\"]').click();true");await sleep(80)};
 const opaque=p=>p&&p.every(x=>x[3]===255);
 await until(readyTiles,"initial cache",8000);
 await test('decoded initial raster at level 12',()=>ev("state.mapZoom===12&&state.forceOffline===true&&state.opsecStrict===true"));
 await test('first wider zoom has locally prepared parent coverage',async()=>{
   await until(()=>evaluate(()=>{const sc=document.getElementById("miniMap")._gisZoomRasterScene;return [...sc.atlas.values()].filter(a=>a.z===11).length>=24}),"parent cache prepared",6000);
   await setDelay(11,1200);await zoomButton(-1);const a=await underlay();report.firstZoomOut=a;
   return a?.zoom===11&&opaque(a.pixels)&&a.fading>0;
 });
 await test('first zoom out and return complete without retained plane',async()=>{
   await until(readyTiles,"first zoom out",8000);await until(settled,"first plane retired",4000);
   await zoomButton(1);await until(readyTiles,"return level12",8000);await until(settled,"return plane retired",4000);
   return ev("state.mapZoom===12");
 });
 await test('zoom in retains all sampled previous pixels during delayed cache',async()=>{
   await setDelay(13,1200);await zoomButton(1);const a=await underlay();report.zoomInUnderlay=a;
   return a?.zoom===13&&opaque(a.pixels)&&a.pixels[0][1]>a.pixels[0][0]&&a.fading>0;
 });
 await test('new tiles become visible and underlay retires after fade',async()=>{
   await until(readyTiles,"level13 decoded",8000);await until(settled,"retire underlay",4000);
   return evaluate(()=>[...document.querySelectorAll("#miniMap .tile-layer > .tile-wrap > img.tile[data-layer]")].every(i=>Number(getComputedStyle(i).opacity)===1&&!i.classList.contains("gis-zoom-enter")));
 });
 await test('zoom out reuses previous wider raster while exact tile cache delayed',async()=>{
   await setDelay(12,1200);await zoomButton(-1);const a=await underlay();report.zoomOutUnderlay=a;
   return a?.zoom===12&&opaque(a.pixels)&&a.fading>0;
 });
 await test('zoom out completes and releases temporary plane',async()=>{await until(readyTiles,"level12 decoded",8000);return until(settled,"retire zoom out",4000)});
 await test('rapid zoom changes preserve only current generation',async()=>{
   await setDelay(13,1200);await setDelay(14,1000);await zoom(13);await sleep(80);await zoom(14);await sleep(80);await zoom(13);
   const a=await underlay();report.rapidUnderlay=a;
   if(a?.zoom!==13||!opaque(a.pixels)||a.atlas>80||a.w*a.h>4000000)return false;
   await until(readyTiles,"rapid tiles",8000);await until(settled,"rapid retirement",4000);
   return evaluate(()=>{const r=document.getElementById("miniMap"),s=r._gisZoomRasterScene;return s.generation===r._mapTileGen&&r.querySelectorAll(".gis-zoom-raster-underlay").length===0});
 });
 await test('actual wheel zoom keeps decoded raster during commit',async()=>{
   await setDelay(14,1200);
   const pt=await evaluate(()=>{const b=document.querySelector("#miniMap .tile-map").getBoundingClientRect();return {x:b.left+b.width*.42,y:b.top+b.height*.42}});
   await call('Input.dispatchMouseEvent',{type:'mouseWheel',x:pt.x,y:pt.y,deltaX:0,deltaY:-120});
   await until(()=>ev("state.mapZoom>13"),"wheel zoom",5000);
   const a=await underlay();report.wheelUnderlay=a;
   if(!a||!opaque(a.pixels))return false;
   await until(readyTiles,"wheel tiles",8000);await until(settled,"wheel plane retired",4000);
   await setDelay(13,0);await zoom(13);await until(readyTiles,"return level13",8000);
   return until(settled,"wheel return retired",4000);
 });
 await test('offline cache miss keeps old raster and existing missing flags',async()=>{
   await setMiss(14,true);await setDelay(14,100);await zoom(14);await sleep(700);
   const a=await underlay();report.missingUnderlay=a;
   return a?.zoom===14&&opaque(a.pixels)&&await ev("document.querySelectorAll('#miniMap .tile-wrap.tile-missing').length>0&&state.forceOffline===true");
 });
 await test('layer change invalidates retained raster',async()=>{
   await ev("state.mapLayer='sat';renderTileMap(0,0,14);true");
   return evaluate(()=>{const r=document.getElementById("miniMap");return !r.querySelector(".gis-zoom-raster-underlay")&&r._gisZoomRasterScene.layerId==="sat"&&r._gisZoomRasterScene.atlas.size===0});
 });
 await test('policy change invalidates retained raster',async()=>{
   await ev("state.mapLayer='osm';__zoomFixture.miss[14]=false;__zoomFixture.delays[14]=0;renderTileMap(0,0,12);true");
   await until(readyTiles,"policy fixture",8000);
   await ev("state.opsecStrict=false;renderTileMap(0,0,13);true");
   const a=await underlay();await ev("state.opsecStrict=true;renderTileMap(0,0,13);true");return a===null;
 });
 await test('world wrap, fractional zoom and exact coverage math',()=>evaluate(()=>{
   const world=256*2**12.5,scene={zoom:12.5,originX:world-100,originY:0,width:300,height:300};
   const r=gisZoomRasterRects(scene,{z:12,x:0,y:0})[0];
   return !!r&&Math.abs(r.x-100)<1e-5&&Math.abs(r.w-256*Math.SQRT2)<1e-5&&
    gisZoomRasterCovered({l:0,r:100,t:0,b:100},[{x:0,y:0,w:50,h:100},{x:50,y:0,w:50,h:100}])&&
    !gisZoomRasterCovered({l:0,r:100,t:0,b:100},[{x:0,y:0,w:49,h:100},{x:50,y:0,w:50,h:100}]);
 }));
 await test('mobile pinch performs zoom and maintains current raster generation',async()=>{
   await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
   await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
   await sleep(400);await setDelay(12,0);await setDelay(13,100);await setMiss(14,false);
   await ev("state.viewCenter={lat:0,lon:0};renderTileMap(0,0,12);true");
   await until(readyTiles,"mobile level12",8000);
   const r=await evaluate(()=>{const b=document.querySelector("#miniMap .tile-map").getBoundingClientRect();return {x:b.left+b.width*.5,y:b.top+b.height*.45}});
   const points=(n)=>[{x:r.x-n,y:r.y,id:1},{x:r.x+n,y:r.y,id:2}];
   await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points(30)});
   for(const n of [38,46,54,63]){await call('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points(n)});await sleep(80)}
   await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await until(()=>ev("state.mapZoom>12"),"mobile pinch zoom",9000);
   const a=await underlay();report.mobilePinch={zoom:await ev("state.mapZoom"),underlay:a};
   await until(readyTiles,"mobile pinch tiles",8000);await until(settled,"mobile pinch retirement",4000);
   return evaluate(()=>{const r=document.getElementById("miniMap"),s=r._gisZoomRasterScene;return s.generation===r._mapTileGen&&s.atlas.size<=80&&(r._gisZoomRasterWarmJobs?.active||0)<=2});
 });
 await test('no sensor starts, no external requests, no unhandled errors',()=>ev("__qaGps.watches===0&&state.forceOffline&&state.opsecStrict")&&report.exceptions.length===0&&report.consoleErrors.length===0);
 report.status='PASS';
}
main().catch(e=>report.error=String(e.stack||e).slice(0,1600)).finally(async()=>{report.finishedAt=new Date().toISOString();report.passed=report.tests.length;report.total=17;fs.writeFileSync('LIVE333-R2-RESULTS.json',JSON.stringify(report,null,2));console.log('RESULT '+JSON.stringify(report));try{if(ws?.readyState===1)await call('Browser.close',{},2000).catch(()=>{})}catch{}try{ws?.close()}catch{}try{browser?.kill()}catch{}server?.close();process.exit(report.status==='PASS'?0:2)});
