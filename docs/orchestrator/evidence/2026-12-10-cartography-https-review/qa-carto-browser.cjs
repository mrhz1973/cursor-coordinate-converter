'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=__dirname,q=path.join(root,'cartography-https-candidate'),b=fs.readFileSync(path.join(q,'runtime-candidate.html')),m=JSON.parse(fs.readFileSync(path.join(q,'MANIFEST.json')));
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
assert.equal(sha(b),m.candidateRuntimeSha256);
const url='https://ionos-n8n-new.tailc01234.ts.net/gis?v=cartography-fixture',origin=new URL(url).origin,profile=fs.mkdtempSync(path.join(os.tmpdir(),'tmar-gis-carto-browser-')),edge=path.join(process.env['ProgramFiles(x86)'],'Microsoft','Edge','Application','msedge.exe');
let child,ws,id=0,doc=false,jpeg=null;
const pending=new Map(),errors=[],blocked=[],fulfilled=[],tests=[],exceptions=[],sleep=ms=>new Promise(r=>setTimeout(r,ms));
const report={status:'INCOMPLETE',scope:'Windows Edge isolated candidate browser, CDP synthetic document and JPEG, no provider traffic or real GPS',runtimeSha256:m.candidateRuntimeSha256,tests,exceptions,interceptErrors:errors};
function call(method,params={},timeout=20000){return new Promise((resolve,reject)=>{let i=++id,t=setTimeout(()=>{pending.delete(i);reject(Error(method+' timeout'))},timeout);pending.set(i,{resolve,reject,t});ws.send(JSON.stringify({id:i,method,params}))})}
async function ev(expression,timeout=20000){const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true,timeout},timeout+5000);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
function pass(name,v){assert(v,name);tests.push(name);console.log('PASS '+name)}
async function main(){
 child=cp.spawn(edge,['--headless=new','--user-data-dir='+profile,'--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--no-first-run','--no-default-browser-check','--disable-extensions','--disable-background-networking','--disable-component-update','--disable-sync','--disable-default-apps','--disable-features=MediaRouter','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1','--window-size=1440,900','about:blank'],{stdio:'ignore',windowsHide:true});
 let port;for(let k=0;k<100&&!port;k++){try{port=Number(fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/)[0])}catch{}if(!port)await sleep(100)}assert(port);
 const p=(await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.type==='page'&&x.url==='about:blank');assert(p);ws=new WebSocket(p.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 ws.onmessage=e=>{const a=JSON.parse(e.data),p=a.params||{};if(a.id){const x=pending.get(a.id);if(!x)return;clearTimeout(x.t);pending.delete(a.id);a.error?x.reject(Error(a.error.message)):x.resolve(a.result);return}
 if(a.method==='Runtime.exceptionThrown')exceptions.push(String(p.exceptionDetails.exception?.description||p.exceptionDetails.text).slice(0,300));
 if(a.method!=='Fetch.requestPaused')return;
 const u=p.request.url,requestId=p.requestId;
 if(u===url&&!doc&&p.resourceType==='Document'){doc=true;call('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/html; charset=utf-8'},{name:'Cache-Control',value:'no-store'}],body:b.toString('base64')},60000).catch(e=>errors.push(String(e)));return}
 if(jpeg&&[origin+'/_gis_tiles/gsat/10/160/375.jpg',origin+'/_gis_tiles/bsat/10/161/375.jpg'].includes(u)){fulfilled.push(u);call('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'image/jpeg'},{name:'Cache-Control',value:'no-store'}],body:jpeg}).catch(e=>errors.push(String(e)));return}
 if(/^(data:|blob:|about:)/.test(u)){call('Fetch.continueRequest',{requestId}).catch(e=>errors.push(String(e)));return}
 blocked.push(u.startsWith(origin+'/_gis_tiles/')?'unexpected tile route':'secondary');call('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'}).catch(e=>errors.push(String(e)));
 };
 await call('Page.enable');await call('Runtime.enable');await call('Network.enable');await call('Network.setCacheDisabled',{cacheDisabled:true});await call('Network.setBypassServiceWorker',{bypass:true});await call('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]});
 await call('Page.addScriptToEvaluateOnNewDocument',{source:"(()=>{window.__qaGps=0;Object.defineProperty(navigator,'geolocation',{configurable:true,value:{watchPosition(){window.__qaGps++;return 1},clearWatch(){},getCurrentPosition(){window.__qaGps++}}});window.__qaCompass=0;function Mock(){}Mock.requestPermission=()=>{window.__qaCompass++;return Promise.resolve('denied')};Object.defineProperty(window,'DeviceOrientationEvent',{configurable:true,value:Mock});})();"});
 const nav=await call('Page.navigate',{url},60000);assert(!nav.errorText,nav.errorText);
 let ready=false;for(let i=0;i<120;i++){try{ready=await ev("document.readyState==='complete'&&typeof APP_BUILD_NUM!=='undefined'&&APP_BUILD_NUM===337&&!document.body.classList.contains('gis-boot')&&document.getElementById('gpsArchiveImport')?.disabled===false",3000)}catch{}if(ready)break;await sleep(200)}pass('candidate readiness in isolated HTTPS origin',doc&&ready);
 jpeg=await ev("(()=>{const c=document.createElement('canvas');c.width=2;c.height=2;const x=c.getContext('2d');x.fillStyle='#637b8f';x.fillRect(0,0,2,2);return c.toDataURL('image/jpeg',0.9).split(',')[1]})()");
 pass('canonical Google and Bing tile URLs',await ev("buildTileUrl(TILE_LAYERS.gsat,10,160,375)===location.origin+'/_gis_tiles/gsat/10/160/375.jpg'&&buildTileUrl(TILE_LAYERS.bsat,10,161,375)===location.origin+'/_gis_tiles/bsat/10/161/375.jpg'"));
 await ev("state.forceOffline=true;state.opsecStrict=true;state._gsatConsentGranted=false;state._bingConsentGranted=false;true");
 pass('forced offline blocks both satellite layers',await ev("!tileFetchAllowed('gsat')&&!tileFetchAllowed('bsat')"));
 await ev("state.forceOffline=false;true");
 pass('OPSEC consent required separately for Google and Bing',await ev("!tileFetchAllowed('gsat')&&!tileFetchAllowed('bsat')&&(state._gsatConsentGranted=true,tileFetchAllowed('gsat')&&!tileFetchAllowed('bsat'))&&(state._gsatConsentGranted=false,state._bingConsentGranted=true,!tileFetchAllowed('gsat')&&tileFetchAllowed('bsat'))"));
 await ev("state.forceOffline=true;state._gsatConsentGranted=false;state._bingConsentGranted=false;true");
 const render="async (id,x)=>{const q=document.createElement('div');q.style.cssText='position:fixed;left:-1000px;top:0;width:256px;height:256px';q.innerHTML='<div class=\"tile-map\"><div class=\"tile-wrap tile-pending\"><img class=\"tile\"><div class=\"tile-void\"></div></div></div>';q._mapTileGen=1;document.body.append(q);const w=q.querySelector('.tile-wrap');w.dataset.xw=String(x);w.dataset.y='375';w.dataset.z='10';w.dataset.tkey=makeTileKey(id,10,x,375);try{await hydrateMapTiles(q,id,TILE_LAYERS[id],10,0,0,1,undefined);const img=w.querySelector('img');if(img.src.startsWith('blob:')&&!img.complete)await new Promise(r=>{img.onload=r;img.onerror=r;setTimeout(r,1000)});return {missing:w.classList.contains('tile-missing'),network:w.classList.contains('tile-network'),loaded:img.complete&&img.naturalWidth>0}}finally{q.remove()}}";
 const f0=fulfilled.length;const offline=await ev('('+render+')("gsat",160)');pass('offline cache miss shows placeholder without tile request',offline.missing&&fulfilled.length===f0);
 await ev("state.forceOffline=false;state._gsatConsentGranted=true;state._bingConsentGranted=true;true");
 const a=await ev('('+render+')("gsat",160)');pass('Google renderer consumes same-origin synthetic JPEG',a.network&&a.loaded&&fulfilled.includes(origin+'/_gis_tiles/gsat/10/160/375.jpg'));
 const c=await ev('('+render+')("bsat",161)');pass('Bing renderer consumes same-origin synthetic JPEG',c.network&&c.loaded&&fulfilled.includes(origin+'/_gis_tiles/bsat/10/161/375.jpg'));
 await ev("state.forceOffline=true;state._gsatConsentGranted=false;state._bingConsentGranted=false;true");
 pass('no implicit GPS or compass acquisition',await ev('window.__qaGps===0&&window.__qaCompass===0'));
 await sleep(200);
 assert.equal(fulfilled.length,2);assert.equal(errors.length,0);assert.equal(exceptions.length,0);report.status='PASS';
}
main().catch(e=>{report.error=String(e.stack||e).slice(0,2000)}).finally(async()=>{report.fulfilledSyntheticTileCount=fulfilled.length;report.blockedRequests=blocked.length;report.unexpectedTileRequests=blocked.filter(x=>x==='unexpected tile route').length;fs.writeFileSync(path.join(root,'CARTO-BROWSER-RESULTS.json'),JSON.stringify(report,null,2)+'\n');console.log('RESULT '+JSON.stringify(report));try{if(ws?.readyState===1){await call('Browser.close',{},2000).catch(()=>{});ws.close()}}catch{}try{if(child?.exitCode===null)child.kill()}catch{}for(let i=0;i<6;i++){try{fs.rmSync(profile,{recursive:true,force:true});break}catch{await sleep(200)}}process.exit(report.status==='PASS'?0:2)});
