'use strict';
// QA only. Exact HTML, two ephemeral loopback sites, synthetic data and providers.
// Node >=22, Edge. Run at the repository root with the FULL SHA of the candidate.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const cp = require('node:child_process');
const http = require('node:http');
const {once} = require('node:events');
const {createHash} = require('node:crypto');
const assert = require('node:assert/strict');
const {setTimeout:sleep} = require('node:timers/promises');

const lab=process.argv[2]==='--lab-recovery-consent'?require('./recovery_consent_lab.cjs'):null;
if(lab)assert.equal(process.argv.length,3);
const source = lab?lab.baseline:process.argv[2];
assert.match(source, /^[0-9a-f]{40}$/);
const git = (...args)=>cp.execFileSync('git',args,{maxBuffer:32*1024*1024,windowsHide:true});
const sha = bytes=>createHash('sha256').update(bytes).digest('hex');
const runtime = 'coordinate_converter Claude.html';
const input = git('show',source+':'+runtime);
const html = lab?lab.preview(git,input):input;
const updated=require('./release344.cjs');
const compact=require('./release345.cjs');
const reserve=require('./emergency337.cjs');
const emergency=source===reserve.source;
if(emergency)assert.ok(input.equals(reserve.bytes(git)));
const gps=source===compact.source?compact:source===updated.source?updated:require('./gps_start343.cjs');
const lastGps=source===gps.source;
if(lastGps)gps.pin(git);
const writer=lastGps||source==='fdf93c76bbeaf5985129b2d7b700e3cc34a910e4';
const build=emergency?337:lab?"LAB":lastGps?(gps.build||343):writer?342:341;
const digest = emergency?reserve.sha:lab?lab.labSha:lastGps?gps.sha:writer?'1b32bba39dad5ab5a1b25bda4076c0a14c845d417edaca6dbc71128f065f2be9':'d4c3692e985c2f7248d32e9817048249a7c68979715ae29fbf04b0cfb545118b';
assert.equal(sha(html),digest);
const assets = require('./LAYOUT.json').isolated_test_proposal.asset_sha256;
const files = new Map([['/gis',[html,'text/html; charset=utf-8']]]);
for(const [route,pin] of Object.entries(assets)){
  const bytes=git('show',source+':'+route.slice(1));
  assert.equal(sha(bytes),pin);
  files.set(route,[bytes,route.endsWith('svg')?'image/svg+xml':route.endsWith('png')?'image/png':'text/plain']);
}
assert.equal(files.size,6);
const edge=process.platform==='darwin'?'/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge':
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const result={source,sha256:digest,bytes:html.length,started:new Date(),os:process.platform,
  scope:'Edge / two HTTP loopback origins / synthetic data and intercepted providers only',
  status:'INCOMPLETE',cases:[],documents:0,assets:0,errors:[],blocked:0,
  mocks:{carto:0,meteo:0},realProviderTransfers:0};
if(emergency)Object.assign(result,{emergencyOnly:true,releaseAuthorized:false});
if(lab)Object.assign(result,{scope:'LAB_ONLY_CONSENT_RECOVERY / Edge loopback, synthetic data, intercepted providers',
  source:null,inputCommit:lab.baseline,inputSha256:lab.inputSha,experimental:true,releaseAuthorized:false});
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'tmar-341-'));
const servers=[], sites=[], pending=new Map(), mocked=new Set();
let child, socket, session, seq=0, active='', permit=false, step='';
const test=(name)=>{step=name};
const pass=()=>{result.cases.push(step)};
const flag=kind=>{const e=result.errors.find(e=>e.kind===kind&&e.step===step);if(e)e.count++;else result.errors.push({step,kind,count:1})};
const policy="default-src 'none'; script-src 'unsafe-inline' blob:; worker-src blob:; "+
  "style-src 'unsafe-inline'; font-src data:; img-src 'self' data: blob: https://*.basemaps.cartocdn.com; "+
  "connect-src https://api.open-meteo.com https://*.basemaps.cartocdn.com; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
async function listen(){
  const srv=http.createServer((req,res)=>{
    const u=new URL(req.url,'http://127.0.0.1');
    const entry=files.get(u.pathname);
    if(req.method!=='GET'||!entry||req.headers.host!=='127.0.0.1:'+srv.address().port ||
       (u.search && u.pathname!=='/gis') || req.headers.cookie){
      flag('unexpected local request');res.writeHead(404);res.end();return;
    }
    res.writeHead(200,{'Content-Type':entry[1],'Content-Length':entry[0].length,
      'Cache-Control':'no-store','Content-Security-Policy':policy,'Referrer-Policy':'no-referrer'});
    res.end(entry[0]);
  });
  servers.push(srv);
  srv.listen(0,'127.0.0.1');await once(srv,'listening');
  sites.push('http://127.0.0.1:'+srv.address().port);
}
function send(method,params={},sessionId=session){
  const id=++seq;
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{pending.delete(id);reject(Error('timeout '+method))},15000);
    pending.set(id,{resolve,reject,timer,method});
    socket.send(JSON.stringify({id,method,params,sessionId:sessionId??undefined}));
  });
}
function provider(u){
  if(u.protocol!=='https:'||u.port)return;
  if(u.hostname==='api.open-meteo.com'&&u.pathname==='/v1/elevation')return 'meteo';
  if(/^[a-d]\.basemaps\.cartocdn\.com$/.test(u.hostname)&&u.pathname.startsWith('/rastertiles/voyager/'))return 'carto';
}
async function route(p){
  const u=new URL(p.request.url),requestId=p.requestId;
  const doc=p.resourceType==='Document'&&u.href===active;
  const asset=u.origin===new URL(active).origin&&files.has(u.pathname)&&u.pathname!=='/gis'&&!u.search;
  if(p.request.method==='GET'&&(doc||asset)){
    if(doc)result.documents++;else result.assets++;
    return send('Fetch.continueRequest',{requestId});
  }
  const k=provider(u);
  if(permit && k && p.request.method==='GET'){
    result.mocks[k]++;
    mocked.add(p.networkId);
    const body=k==='meteo'?Buffer.from('{"elevation":[120]}').toString('base64'):
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    return send('Fetch.fulfillRequest',{requestId,responseCode:200,body,responseHeaders:[
      {name:'Content-Type',value:k==='meteo'?'application/json':'image/png'},
      {name:'Access-Control-Allow-Origin',value:'*'},{name:'Cache-Control',value:'no-store'}]});
  }
  result.blocked++;flag('unexpected request '+(k||p.resourceType));
  return send('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'});
}
function receive({data}){
  const m=JSON.parse(data);
  if(m.id){
    const item=pending.get(m.id);
    if(!item)return;
    pending.delete(m.id);clearTimeout(item.timer);
    if(m.error)item.reject(Error(item.method+' '+m.error.code));else item.resolve(m.result);
    return;
  }
  if(m.sessionId!==session)return;
  const p=m.params;
  if(m.method==='Fetch.requestPaused')route(p).catch(()=>flag('interception'));
  if(m.method==='Network.responseReceived'){
    const u=new URL(p.response.url);
    if(!/^https?:$/.test(u.protocol))return;
    if(!sites.includes(u.origin)&&!mocked.has(p.requestId)){result.realProviderTransfers++;flag('foreign');}
    if(p.response.status!==200)flag('HTTP '+p.response.status);
  }
  if(m.method==='Runtime.exceptionThrown')flag('JS exception');
  if(m.method==='Runtime.consoleAPICalled'&&p.type==='error')flag('console.error');
  if(m.method==='Log.entryAdded'&&p.entry.level==='error')flag('log '+p.entry.source);
}
async function js(expression){
  const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description?.slice(0,135)||'evaluate');
  return r.result.value;
}
async function wait(expression,label){
  for(let n=0;n<130;n++){
    if(await js(expression))return;
    await sleep(100);
  }
  throw Error('timeout '+label);
}
async function click(selector){
  const pos=await js('('+function(selector){
    const el=document.querySelector(selector);
    if(!el)throw Error('missing '+selector);
    el.scrollIntoView({block:'center',behavior:'instant'});
    const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
    if(!r.width||!r.height||!el.contains(document.elementFromPoint(x,y)))throw Error('not clickable '+selector);
    return {x,y};
  }.toString()+')('+JSON.stringify(selector)+')');
  for(const type of ['mousePressed','mouseReleased'])
    await send('Input.dispatchMouseEvent',{...pos,type,button:'left',clickCount:1});
}
function guard(){
  window.qa={gps:0,heading:0,csp:0,early:0};
  addEventListener('securitypolicyviolation',e=>{qa.csp++;qa.directive=e.effectiveDirective;
    try{qa.target=new URL(e.blockedURI).hostname}catch{} });
  Object.defineProperty(navigator,'geolocation',{value:{
    getCurrentPosition(){qa.gps++},watchPosition(){qa.gps++;return 1},clearWatch(){}
  }});
  function Orientation(){}
  Orientation.requestPermission=()=>{qa.heading++;return Promise.resolve('denied')};
  Object.defineProperty(window,'DeviceOrientationEvent',{value:Orientation});
  // Extra check for work queued before the actual confirmation.
  const fetch0=window.fetch;
  window.fetch=function(...a){
    if(typeof state!=='undefined' && state.forceOffline && /^https:/.test(String(a[0])))qa.early++;
    return fetch0.apply(this,a);
  };
}
async function start(){
  await listen();await listen();assert.notEqual(...sites);
  result.sites=sites;
  child=cp.spawn(edge,['--headless=new','--user-data-dir='+profile,'--remote-debugging-port=0',
    '--remote-debugging-address=127.0.0.1','--no-first-run','--no-default-browser-check',
    '--disable-background-networking','--disable-sync','--disable-extensions','--disable-component-update',
    '--disable-default-apps','--disable-features=MediaRouter','--no-proxy-server',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','about:blank'],
    {windowsHide:true,stdio:'ignore'});
  let fields;
  for(let n=0;n<90;n++){
    try{fields=fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/);if(fields[1])break}catch{}
    await sleep(120);
  }
  assert.match(fields[0],/^\d+$/);assert.match(fields[1],/^\/devtools\/browser\/[0-9a-f-]+$/);
  socket=new WebSocket('ws://127.0.0.1:'+fields[0]+fields[1]);
  await once(socket,'open');socket.addEventListener('message',receive);
  result.browser=(await send('Browser.getVersion')).product;
  const {targetId}=await send('Target.createTarget',{url:'about:blank'});
  session=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId;
  for(const domain of ['Page','Runtime','Log','Network'])await send(domain+'.enable');
  await send('Network.setCacheDisabled',{cacheDisabled:true});
  await send('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]});
  await send('Page.addScriptToEvaluateOnNewDocument',{source:'('+guard.toString()+')()'});
}
async function check(){
  await sleep(350);
  assert.deepEqual(await js('window.qa'),{gps:0,heading:0,csp:0,early:0});
  assert.deepEqual(result.errors,[]);
}
async function boot(idx,width,stored,strict=false){
  permit=false;
  await send('Page.navigate',{url:'about:blank'});
  await wait('location.href==="about:blank" && document.readyState==="complete"','teardown');
  await send('Emulation.setDeviceMetricsOverride',{width,height:width<600?844:900,deviceScaleFactor:1,mobile:width<600});
  active=sites[idx]+'/gis?v='+build+'-'+result.documents;
  const nav=await send('Page.navigate',{url:active});assert.ok(!nav.errorText);
  await wait('location.href==='+JSON.stringify(active)+' && document.readyState==="complete" && '+
    'typeof APP_BUILD_NUM!=="undefined" && APP_BUILD_NUM==='+JSON.stringify(build)+' && !document.body.classList.contains("gis-boot") '+
    '&& document.getElementById("gpsArchiveImport")?.disabled===false','GIS ready');
  assert.deepEqual(await js('['+
    'state.forceOffline,state._savedForceOffline,state.opsecStrict,!!document.getElementById("chkForceOffline").checked,'+
    'internetApiFetchAllowed(),tileFetchAllowed("osm"),isEffectivelyOnline(),'+
    'document.querySelector("#netStatus .net-label").textContent===t("net.forced"),'+
    'getSessionExportObject().settings.forceOffline,APP_BUILD_ID]'),
    [true,stored,strict,true,false,false,false,true,stored,emergency?reserve.block:lab?'GIS-LAB-RECOVERY-ONLY':build===345?'GIS-GPS-RECOVERY-A':build===344?'GIS-GPS-ROLLBACK-A':lastGps?'GIS-LAST-GPS-A':writer?'GIS-V2-PROFILE-WRITER-A':'GIS-V2-NET-CONSENT-A']);
  await js('window.dispatchEvent(new Event("online")); document.getElementById("netStatus").click(); true');
  assert.equal(await js('state.forceOffline&&!document.getElementById("opsecStrictConfirmDialog").open'),true);
  await check();
}
async function cookies(){
  test('cookie scope 443 and 9443 on the same synthetic hostname');
  const a='https://gis-qa.invalid/gis',b='https://gis-qa.invalid:9443/gis';
  const c='https://test-qa.invalid:9443/gis';
  const names=async url=>(await send('Network.getCookies',{urls:[url]})).cookies.map(x=>x.name).sort();
  const add=async (url,name,path,httpOnly)=>assert.ok((await send('Network.setCookie',
    {url,name,value:'fixture',path,secure:true,httpOnly,sameSite:'Strict'})).success);
  assert.deepEqual(await names(a),[]);
  await add(a,'site','/',true);await add(a,'runtime','/gis',false);
  await add(a,'unrelated','/unrelated',true);
  assert.deepEqual(await names(b),['runtime','site']);
  await add(b,'test','/',true);
  assert.deepEqual(await names(a),['runtime','site','test']);
  assert.deepEqual(await names(c),[]);
  result.cookieGate='SHARED_BY_PORT_CONFIRMED_SYNTHETIC';
  pass();
}
async function storage(tag,mode){
  const key='qa341:0/0/0',db=await getTileDB();
  const tile=value=>new Promise((resolve,reject)=>{
    const tx=db.transaction(TILE_IDB.store,value?'readwrite':'readonly');
    const store=tx.objectStore(TILE_IDB.store);
    const req=value?store.put(value,key):store.get(key);
    tx.oncomplete=()=>resolve(req.result);
    tx.onabort=tx.onerror=()=>reject(Error('tile transaction'));
  });
  const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
  const coords=[[2,1],[3,2],[4,2]];
  const poly=[[[2,1],[3,1],[3,2],[2,1]]];
  const apply=fc=>{
    const name='fixture.geojson',sel={waypoints:false,savedTracks:true,polygons:true};
    const parsed=spatialGeojsonTextToFeatureCollection(JSON.stringify(fc));
    const row=gisImportHubAttachClassify({name},gisImportHubClassifyFeatureCollection(parsed),parsed,name);
    const h={phase:'preview',files:[row],selection:sel};
    const pre=gisImportHubPrevalidate(h,sel);
    assert(pre.ok,'import preflight '+pre.reason);
    const added=gisImportHubMutateApply(h,sel);
    assert(added.tracks===1&&added.polygons===1&&saveStore(),'create and save');
  };
  if(mode==='seed'){
    assert(!state.savedTracks.length&&!state.gisPolygons.length&&!state.mapWaypoints.length&&
      !localStorage.getItem('qa341')&&(await tile())===undefined,'clean origin');
    state.mapWaypoints.push({id:tag,lat:1,lon:2,name:tag,meta:null});
    apply({type:'FeatureCollection',features:[
      {type:'Feature',properties:{name:tag},geometry:{type:'LineString',coordinates:coords}},
      {type:'Feature',properties:{name:tag},geometry:{type:'Polygon',coordinates:poly}}]});
    localStorage.setItem('qa341',tag);await tile(new Blob([tag]));
  }
  const stored=JSON.parse(localStorage.getItem(STORAGE_KEY));
  assert(stored.settings.forceOffline===state._savedForceOffline&&
    !('_savedForceOffline' in stored.settings)&&stored.settings.opsecStrict===state.opsecStrict,'settings');
  assert((await (await tile()).text())===tag && localStorage.getItem('qa341')===tag,'local and tile');
  assert(state.mapWaypoints.length===1&&state.mapWaypoints[0].name===tag&&
    state.mapWaypoints[0].lat===1&&stored.mapWaypoints[0].lon===2,'waypoint');
  const exportBoth=()=>{
    const line=savedTrackToFeatureCollection(state.savedTracks.at(-1)).features[0];
    const face=polygonBuildGeoJson().features.at(-1);
    assert(JSON.stringify(line.geometry.coordinates)===JSON.stringify(coords),'track data');
    assert(JSON.stringify(face.geometry.coordinates)===JSON.stringify(poly),'polygon data');
    return {type:'FeatureCollection',features:[line,face]};
  };
  if(mode==='roundtrip')apply(exportBoth());
  exportBoth();
  const n=mode==='roundtrip'||mode==='after'?2:1;
  assert(state.gisPolygons.length===n&&state.savedTracks.length===n,'counts');
  return true;
}
const data=(tag,mode)=>js('('+storage.toString()+')('+JSON.stringify(tag)+','+JSON.stringify(mode)+')');
async function setLegacy(value,strict,lang){
  await js('('+function(value,strict,lang){
    const raw=JSON.parse(localStorage.getItem(STORAGE_KEY));
    Object.assign(raw.settings,{forceOffline:value,opsecStrict:strict,lang});
    localStorage.setItem(STORAGE_KEY,JSON.stringify(raw));
  }.toString()+')('+[value,strict,lang].map(v=>JSON.stringify(v)).join(',')+')');
}
async function badge(){
  if(await js('document.getElementById("headerSettingsMenu").hidden'))await click('#btnHeaderSettings');
  await sleep(160);await click('#netStatus');
}
async function question(){
  await wait('document.getElementById("opsecStrictConfirmDialog").open','dialog');
  await sleep(200);
  assert.ok(await js('document.activeElement.id==="opsecStrictConfirmCancel" && state.forceOffline && '+
    'document.getElementById("opsecStrictConfirmBody").textContent.includes("coordinate") && '+
    'document.getElementById("chkForceOffline").checked'));
  assert.equal(await js('showOpsecStrictConfirmDialog("other","other")'),false);
  await js('document.getElementById("opsecStrictConfirmOk").click();true');
  assert.ok(await js('document.getElementById("opsecStrictConfirmDialog").open && state.forceOffline'));
}
async function run(){
  await start();
  if(!writer&&!lab&&!emergency)await cookies(); // Cookie scoping is independent of the new document boot.
  test('fresh desktop, synthetic waypoint, track, polygon and IndexedDB');
  await boot(0,1440,true);await data('alpha','seed');await check();pass();
  test('fresh mobile, independent origin and cache');
  await boot(1,390,true);await data('beta','seed');
  await setLegacy(false,true,'fr');await check();pass();
  test('restored offline, export / validated GeoJSON import of tracks and polygons');
  await boot(0,1440,true);await data('alpha','roundtrip');await check();pass();
  test('refuse, repeated prompt, synthetic click and Escape');
  await badge();await question();await click('#opsecStrictConfirmCancel');
  assert.ok(await js('state.forceOffline'));await badge();await question();
  for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  await wait('!document.getElementById("opsecStrictConfirmDialog").open','Escape');
  assert.ok(await js('state.forceOffline'));await check();pass();
  test('trusted opt-in, intercepted map and elevation, saved false');
  await badge();await question();await check();
  permit=true;await click('#opsecStrictConfirmOk');
  await wait('!state.forceOffline && isEffectivelyOnline() && internetApiFetchAllowed()','online');
  assert.equal(await js('fetchElevation(1.2345,2.3456)'),120);
  await sleep(700);
  assert.ok(result.mocks.carto>0&&result.mocks.meteo>0,'expected synthetic provider calls');
  await check();await data('alpha','after');pass();
  test('reload revokes consent, ordinary saves keep prior false, passive REC');
  await boot(0,390,false);assert.ok(await js('saveStore()'));await data('alpha','after');
  await js('document.getElementById("btnGpsRecorder").click();true');
  await wait('document.getElementById("gpsHudOptions").getBoundingClientRect().width>0','passive REC');
  await check();pass();
  test('legacy false + OPSEC strict, mobile confirmation does not unlock providers');
  await boot(1,390,false,true);assert.equal(await js('state.lang'),'fr');await data('beta','read');
  await badge();await question();await click('#opsecStrictConfirmOk');
  await wait('!state.forceOffline','strict online');
  assert.ok(await js('state.opsecStrict&&!internetApiFetchAllowed()&&!tileFetchAllowed("osm")&&!tileFetchAllowed("google")'));
  assert.equal(await js('fetchElevation(1.5,2.5)'),null);await check();pass();
  test('revoke from badge, persisted true');
  await badge();await wait('state.forceOffline&&state._savedForceOffline','offline');
  await data('beta','read');await check();pass();
  test('legacy false without strict, incidental save and checkbox cancel');
  await setLegacy(false,false,'en');await boot(1,1440,false);assert.ok(await js('saveStore()'));
  await data('beta','read');assert.equal(await js('state.lang'),'en');
  await js('openLayersPanel(); document.getElementById("offlineTilePanel").open=true;true');
  await sleep(350);await click('#chkForceOffline');await question();
  await click('[data-close-opsec-strict-confirm]');
  assert.ok(await js('state.forceOffline&&document.getElementById("chkForceOffline").checked'));await check();pass();
  test('checkbox opt-in and immediate offline revocation');
  await click('#chkForceOffline');await question();permit=true;
  await click('#opsecStrictConfirmOk');await wait('!state.forceOffline','checkbox grant');await sleep(650);
  assert.equal(await js('fetchElevation(1.3456,2.4567)'),120);
  await check();permit=false;await click('#chkForceOffline');
  assert.ok(await js('state.forceOffline&&state._savedForceOffline&&!internetApiFetchAllowed()'));
  assert.equal(await js('fetchElevation(2.5678,3.6789)'),null);
  await check();await data('beta','read');pass();
  test('malformed preference ignored, OPSEC preserved, narrow viewport');
  await setLegacy('false',true,'it');await boot(1,320,true,true);
  assert.equal(await js('state.lang'),'it');await check();pass();
  assert.equal(result.documents,7);assert.equal(result.realProviderTransfers,0);
  result.status='PASS_SCOPED';
}
async function cleanup(){
  // A failed browser shutdown must not leave loopback listeners alive.
  for(const server of servers){server.closeAllConnections();server.close()}
  if(socket?.readyState===1){
    const closed=once(socket,'close');
    await send('Browser.close',{},null).catch(()=>{});
    await Promise.race([closed,sleep(3000)]);
    assert.equal(socket.readyState,3);
    if(child?.exitCode!==null)await sleep(750);
  }
  if(child&&child.exitCode===null){
    const done=once(child,'exit');
    // Only this fixture's child is eligible for cleanup.
    await Promise.race([done,sleep(1800)]);
    if(child.exitCode===null)child.kill();
    await Promise.race([done,sleep(2000)]);
    assert.ok(child.exitCode!==null||child.signalCode);
  }
  socket?.close();
  assert.equal(path.dirname(profile),path.resolve(os.tmpdir()));
  assert.match(path.basename(profile),/^tmar-341-[a-zA-Z0-9]+$/);
  fs.rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});
  result.profileRemoved=!fs.existsSync(profile);
}
(async()=>{
  try{await run()}catch(e){
    result.failedAt=step;result.reason=e.message.slice(0,190);process.exitCode=1;
  }finally{
    try{await cleanup()}catch(e){
      socket?.close();
      result.status='INCOMPLETE';result.profileRemoved=false;
      result.cleanupError=e.code||e.name;process.exitCode=1;
    }
    result.finished=new Date();
    console.log(JSON.stringify(result,null,2));
  }
})();
