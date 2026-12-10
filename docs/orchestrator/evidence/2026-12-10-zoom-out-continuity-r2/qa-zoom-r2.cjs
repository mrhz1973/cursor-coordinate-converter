'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=__dirname,html=fs.readFileSync(path.join(root,'gps-integration-local.html')),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
assert.equal(sha(html),'40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960');
const mode=process.argv[2]||'baseline';
let body=html;
if(mode==='candidate'){
 const s=html.toString('utf8'),a='if (!Number.isFinite(factor) || Math.abs(factor - 1) < 0.002){';
 assert.equal(s.split(a).length,2);
 body=Buffer.from(s.replace(a,'// Do not shrink an incomplete raster plane during the wheel preview.\n    if (!Number.isFinite(factor) || factor < 1 || Math.abs(factor - 1) < 0.002){'));
}
if(mode==='r2'){body=fs.readFileSync(path.join(root,'zoom-out-candidate-r2.html'));assert.equal(sha(body),'d19a17dcb74acddfa50cc7c3ecfcc262e8b65914f97bf99acbb2c194edc7257c')}
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'tmar-gis-zoomqa-')),edge=path.join(process.env['ProgramFiles(x86)'],'Microsoft','Edge','Application','msedge.exe'),url='https://gis-zoom-fixture.invalid/gis';
let child,ws,id=0,documentSent=false;const pending=new Map(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const report={mode,sha256:sha(body),scope:'isolated browser; synthetic cache; no external network; wheel preview and committed raster coverage',status:'INCOMPLETE',interceptErrors:[],exceptions:[],blocked:0,cases:[]};
function call(method,params={},timeout=20000){return new Promise((resolve,reject)=>{const k=++id,t=setTimeout(()=>{pending.delete(k);reject(Error(method+' timeout'))},timeout);pending.set(k,{resolve,reject,t});ws.send(JSON.stringify({id:k,method,params}))})}
async function ev(expression,timeout=20000){const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true,timeout},timeout+5000);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
const sample='(()=>{const root=document.getElementById("miniMap"),m=root.querySelector(".tile-map"),p=m.querySelector(".tile-layer"),mr=m.getBoundingClientRect();const rects=[...p.querySelectorAll(":scope > .tile-wrap > img.tile[data-layer], .gis-pan-cache-slot > img")].filter(i=>i.complete&&i.naturalWidth&&getComputedStyle(i).visibility!=="hidden"&&Number(getComputedStyle(i).opacity)>.95).map(i=>i.getBoundingClientRect());let hit=0,total=0;for(let y=12;y<mr.height-8;y+=24)for(let x=12;x<mr.width-8;x+=24){total++;if(rects.some(r=>mr.left+x>=r.left&&mr.left+x<r.right&&mr.top+y>=r.top&&mr.top+y<r.bottom))hit++}return {zoom:state.mapZoom,preview:!!root._gisWheelPreviewActive,transform:p.style.transform,coverage:total?Math.round(1000*hit/total)/10:0,width:mr.width,height:mr.height,loaded:rects.length,pending:p.querySelectorAll(":scope > .tile-wrap.tile-pending").length,missing:p.querySelectorAll(":scope > .tile-wrap.tile-missing").length,underlay:!!p.querySelector("canvas.gis-zoom-raster-underlay"),sceneWidth:root._gisZoomRasterScene?.width,sceneHeight:root._gisZoomRasterScene?.height,manager:root._gisPanTileContinuity?{phase:root._gisPanTileContinuity.phase,pending:!!root._gisPanTileContinuity.pendingCommit,width:root._gisPanTileContinuity.width,height:root._gisPanTileContinuity.height}:null,rootWidth:root.clientWidth,rootHeight:root.clientHeight}})()';
async function until(f,n=100){for(let i=0;i<n;i++){const x=await f();if(x)return x;await sleep(60)}throw Error('readiness timeout')}
async function main(){
 child=cp.spawn(edge,['--headless=new','--user-data-dir='+profile,'--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--no-first-run','--no-default-browser-check','--disable-extensions','--disable-background-networking','--disable-component-update','--disable-sync','--disable-default-apps','--disable-features=MediaRouter','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1','--window-size=1600,900','about:blank'],{stdio:'ignore',windowsHide:true});
 const port=await until(()=>{try{return Number(fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/)[0])}catch{return 0}});
 const p=(await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.type==='page'&&x.url==='about:blank');assert(p);ws=new WebSocket(p.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 ws.onmessage=e=>{const m=JSON.parse(e.data),p=m.params||{};if(m.id){const x=pending.get(m.id);if(!x)return;clearTimeout(x.t);pending.delete(m.id);m.error?x.reject(Error(m.error.message)):x.resolve(m.result);return}
 if(m.method==='Runtime.exceptionThrown')report.exceptions.push(String(p.exceptionDetails.exception?.description||p.exceptionDetails.text).slice(0,300));
 if(m.method!=='Fetch.requestPaused')return;
 const u=p.request.url,requestId=p.requestId;
 if(u===url&&!documentSent&&p.resourceType==='Document'){documentSent=true;call('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/html; charset=utf-8'},{name:'Cache-Control',value:'no-store'}],body:body.toString('base64')},60000).catch(e=>report.interceptErrors.push(String(e)));return}
 if(/^(data:|blob:|about:)/.test(u)){call('Fetch.continueRequest',{requestId}).catch(e=>report.interceptErrors.push(String(e)));return}
 report.blocked++;call('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'}).catch(e=>report.interceptErrors.push(String(e)));
 };
 await call('Page.enable');await call('Runtime.enable');await call('Network.enable');await call('Network.setCacheDisabled',{cacheDisabled:true});await call('Network.setBypassServiceWorker',{bypass:true});await call('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]});
 await call('Page.addScriptToEvaluateOnNewDocument',{source:"(()=>{window.__qaGps=0;Object.defineProperty(navigator,'geolocation',{configurable:true,value:{watchPosition(){window.__qaGps++;return 1},clearWatch(){},getCurrentPosition(){window.__qaGps++}}});})();"});
 const nav=await call('Page.navigate',{url},60000);assert(!nav.errorText,nav.errorText);
 await until(()=>ev("document.readyState==='complete'&&typeof APP_BUILD_NUM!=='undefined'&&APP_BUILD_NUM===337&&!document.body.classList.contains('gis-boot')&&document.getElementById('gpsArchiveImport')?.disabled===false",3000));
 const setup="(async()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#387d86';x.fillRect(0,0,256,256);x.fillStyle='#efc483';x.fillRect(30,30,196,196);const blob=await new Promise(r=>c.toBlob(r,'image/png'));window.__qaTileBlob=blob;window.__qaHoldLower=false;getTileBlobByKey=async key=>{const z=Number(key.split(':')[1]?.split('/')[0]);if(window.__qaHoldLower&&z<15)await new Promise(r=>setTimeout(r,Math.max(0,window.__qaReadyAt-Date.now())));return blob};state.forceOffline=true;state.opsecStrict=true;state.mapLayer='cyclosm';state.showSeamarks=false;state.showSonarChart=false;state.showHillshadeOverlay=false;state.showWaymarkedHiking=false;state.showStravaRunHeatmap=false;state.viewCenter={lat:35,lon:-120};state.mapZoom=15;state.mapSize='full';const root=document.getElementById('miniMap');root.classList.add('mm-full');document.body.classList.add('gis-mode','mm-full','mm-enlarged');renderTileMap(35,-120,15);return true})()";
 await ev(setup);
 await until(async()=>{const s=await ev(sample);return s.coverage>=99&&s.pending===0});
 const initial=await ev(sample);report.cases.push({name:'initial',...initial});console.log('INITIAL '+JSON.stringify(initial));
 await ev("window.__qaHoldLower=true;window.__qaReadyAt=Date.now()+850;true");
 const point=await ev("(()=>{const m=document.querySelector('#miniMap .tile-map'),r=m.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()");
 await ev("(()=>{const m=document.querySelector('#miniMap .tile-map');m.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:120,deltaMode:0,clientX:"+point.x+",clientY:"+point.y+"}));return true})()");
 await sleep(90);
 const preview=await ev(sample);report.cases.push({name:'wheelOutPreview',...preview});console.log('PREVIEW '+JSON.stringify(preview));
 await sleep(180);
 const pendingOut=await ev(sample);report.cases.push({name:'committedPending',...pendingOut});console.log('COMMIT_PENDING '+JSON.stringify(pendingOut));
 const settled=await until(async()=>{const s=await ev(sample);return s.zoom===14&&!s.preview&&s.coverage>=99&&s.pending===0?s:null},100);report.cases.push({name:'settledOut',...settled});console.log('SETTLED '+JSON.stringify(settled));
 report.gpsCalls=await ev('window.__qaGps');
 assert.equal(report.interceptErrors.length,0);assert.equal(report.exceptions.length,0);assert.equal(report.gpsCalls,0);
 if(mode==='baseline')assert(preview.preview&&preview.coverage<85,'expected zoom-out preview gap not reproduced');
 else assert(!preview.preview&&preview.coverage>=99,'candidate preview still exposes gap');
 if(mode==='r2')assert(pendingOut.zoom===15&&pendingOut.coverage>=99&&pendingOut.manager?.pending,'R2 must preserve old camera during cache preparation');
 report.status='PASS';
}
main().catch(e=>report.error=String(e.stack||e).slice(0,1600)).finally(async()=>{fs.writeFileSync(path.join(root,'ZOOM-'+mode.toUpperCase()+'-RESULTS.json'),JSON.stringify(report,null,2)+'\n');console.log('RESULT '+JSON.stringify(report));try{if(ws?.readyState===1){await call('Browser.close',{},2000).catch(()=>{});ws.close()}}catch{}try{if(child?.exitCode===null)child.kill()}catch{}for(let i=0;i<6;i++){try{fs.rmSync(profile,{recursive:true,force:true});break}catch{await sleep(200)}}process.exit(report.status==='PASS'?0:2)});