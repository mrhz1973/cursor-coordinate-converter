'use strict';
// Mac laboratory only. A new profile, anonymous debugging pipe and temporary
// origins at every run. No access to a user's browser or geographic data.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const cp = require('node:child_process');
const readline = require('node:readline');
const assert = require('node:assert/strict');
const {once} = require('node:events');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const edge = '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge';
const resources=new Map(), errorsBySource={}, local={}, external={}, policy={};
const isFixture=s=>['http://'+report.origins.ref,'http://'+report.origins.test].includes(s);
const assets=['/assets/coverage-tiles.svg','/assets/measure-distance.svg','/assets/measure-polygon.png','/assets/waypoint-map.png','/data/carto/igm/NOTICE.md'];
const count=(map,k)=>{map[k]=(map[k]||0)+1};
const probe=process.argv[2]==='--probe-offline';
assert.ok(process.argv.length===(probe?3:2));
const report = {fixture:probe?'DERIVED_BYTES_ONLY':'PINNED_SNAPSHOTS',errorsBySource,local,external,policy,foreignResponses:0,missingIcon:0,scope:'Mac / temporary loopback HTTP / synthetic storage', started:new Date(),
  result:'INCOMPLETE', cases:[], blocked:0, exceptions:0, errors:0, interceptErrors:0, requests:0};
let browser, server, profile, session, active, seq=0;
const pending = new Map();
function command(method, params={}, idSession=session) {
  const id=++seq;
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{pending.delete(id);reject(Error('timeout '+method))},15000);
    pending.set(id,{resolve,reject,timer,method});
    const frame={id,method,params};
    if(idSession) frame.sessionId=idSession;
    browser.stdio[3].write(JSON.stringify(frame)+'\0');
  });
}
function receive(m) {
  if(m.id){
    const p=pending.get(m.id); if(!p)return;
    pending.delete(m.id);clearTimeout(p.timer);
    if(m.error) p.reject(Error('protocol '+p.method+' '+m.error.code));
    else p.resolve(m.result);
    return;
  }
  if(m.sessionId!==session)return;
  const p=m.params||{};
  if(m.method==='Fetch.requestPaused'){
    const u=new URL(p.request.url);
    const doc = p.resourceType==='Document' && p.request.url===active;
    const resource = u.origin===new URL(active).origin && (assets.includes(u.pathname)||u.pathname==='/favicon.ico') && !u.search;
    const allow = p.request.method==='GET' && (doc||resource);
    if(!allow){
      report.blocked++;
      report.lastBlocked={kind:p.resourceType,method:p.request.method,
        target:isFixture(u.origin)?u.pathname.slice(0,80):u.hostname,hasQuery:!!u.search};
    }
    else if(doc)report.requests++;
    else count(local,u.pathname);
    command(allow?'Fetch.continueRequest':'Fetch.failRequest',
      allow?{requestId:p.requestId}:{requestId:p.requestId,errorReason:'BlockedByClient'})
      .catch(()=>report.interceptErrors++);
  }
  if(m.method==='Network.requestWillBeSent'){
    const u=new URL(p.request.url);
    if(['http:','https:'].includes(u.protocol) && !isFixture(u.origin))
      count(external,u.hostname);
    resources.set(p.requestId,u.pathname);
  }
  if(m.method==='Network.responseReceived'){
    const u=new URL(p.response.url);
    if(['http:','https:'].includes(u.protocol) && !isFixture(u.origin))report.foreignResponses++;
    if(isFixture(u.origin) && u.pathname==='/favicon.ico' && p.response.status===404)
      report.missingIcon++;
    else if(isFixture(u.origin) && p.response.status!==200)report.errors++;
  }
  if(m.method==='Runtime.exceptionThrown') report.exceptions++;
  if(m.method==='Runtime.consoleAPICalled' && p.type==='error') report.errors++;
  if(m.method==='Log.entryAdded' && p.entry.level==='error') {
    const e=p.entry;
    const kind=/fonts\.googleapis\.com/.test(e.text)?'font':/api\.open-meteo\.com/.test(e.text)?'elevation':
      /basemaps\.cartocdn\.com/.test(e.text)?'map':
      resources.get(e.networkRequestId)==='/favicon.ico'||(e.url||'').endsWith('/favicon.ico')?'favicon':'other';
    count(errorsBySource,e.source+'-'+kind);
    if(kind==='other'){
      report.errors++;report.unknownKind=e.source+' '+e.text.replace(/[?#].*/,'').slice(0,90);
    }
  }
}
async function evaluate(expression){
  const r=await command('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(r.exceptionDetails) throw Error((r.exceptionDetails.exception?.description||r.exceptionDetails.text).slice(0,180));
  return r.result.value;
}
async function waitFor(expression,label){
  const timeout=Date.now()+30000;
  while(Date.now()<timeout){
    try {if(await evaluate(expression))return} catch(e){
      if(!e.message.startsWith('protocol Runtime.evaluate'))throw e;
    }
    await sleep(160);
  }
  throw Error('timeout waiting for '+label);
}
function sensors(){
  window.__iso={gps:0,heading:0};
  window.__policy={};
  addEventListener('securitypolicyviolation',e=>{
    let host;
    try {host=new URL(e.blockedURI).hostname}catch {host='non-URL'}
    const label=e.effectiveDirective+' '+host;
    window.__policy[label]=(window.__policy[label]||0)+1;
  });
  Object.defineProperty(navigator,'geolocation',{value:{
    watchPosition(){window.__iso.gps++;return 1},
    getCurrentPosition(){window.__iso.gps++},clearWatch(){}
  }});
  function Deny(){}
  Deny.requestPermission=()=>{window.__iso.heading++;return Promise.resolve('denied')};
  Object.defineProperty(window,'DeviceOrientationEvent',{value:Deny});
}
async function storage(tag,write){
  state.forceOffline=true;state.opsecStrict=true;state.geocodeEnabled=false;
  state.geocodeReverseAuto=false;state.geocodeBatchLoc=false;updateNetStatus();
  const key='tmar-qa-v2:0/0/0', db=await getTileDB();
  const tile=async value=>new Promise((ok,fail)=>{
    const tx=db.transaction(TILE_IDB.store,value?'readwrite':'readonly');
    const store=tx.objectStore(TILE_IDB.store);
    const req=value ? store.put(value,key) : store.get(key);
    tx.oncomplete=()=>ok(req.result);
    tx.onabort=tx.onerror=()=>fail(Error('tile fixture'));
  });
  if(write){
    if(state.mapWaypoints.length || state.savedTracks.length ||
       localStorage.getItem('v2-fixture')!==null || (await tile())!==undefined)
      throw Error('origin not empty');
    const id='qa-'+tag;
    state.mapWaypoints.push({id,lat:1,lon:2,name:tag,meta:null});
    state.savedTracks.push({id,name:tag,closed:false,visible:false,savedAt:1700000000000,
      points:[{lat:1,lon:2},{lat:2,lon:3}]});
    if(!saveStore())throw Error('saveStore failed');
    localStorage.setItem('v2-fixture',tag);
    await tile(new Blob([tag],{type:'application/octet-stream'}));
  }
  const persisted=JSON.parse(localStorage.getItem(STORAGE_KEY));
  const result=await tile();
  return {browser:localStorage.getItem('v2-fixture')===tag,
    map:state.mapWaypoints.length===1 && state.mapWaypoints[0].name===tag &&
        state.mapWaypoints[0].lat===1 && state.mapWaypoints[0].lon===2,
    route:state.savedTracks.length===1 && state.savedTracks[0].name===tag &&
          state.savedTracks[0].points.length===2 && state.savedTracks[0].points[1].lon===3,
    saved:persisted.mapWaypoints.length===1 && persisted.mapWaypoints[0].name===tag &&
          persisted.savedTracks.length===1 && persisted.savedTracks[0].name===tag,
    tile:result instanceof Blob && await result.text()===tag};
}
async function run(){
  assert.ok(process.env.GIS_V2_LOCAL_PACK && process.getuid()>0);
  server=cp.spawn('python3',['-E','-B','-s','-S',path.join(__dirname,probe?'probe_offline.py':'browser_lab.py')],
                  {stdio:['pipe','pipe','inherit']});
  const lines=readline.createInterface({input:server.stdout})[Symbol.asyncIterator]();
  const next=async()=>{const s=await lines.next();assert.equal(s.done,false);return JSON.parse(s.value)};
  const origins=await next();
  for(const name of ['ref','test'])assert.match(origins[name],/^127\.0\.0\.1:\d+$/);
  assert.notEqual(origins.ref,origins.test);
  if(probe){assert.equal(origins.derived.length,2);report.derived=origins.derived;delete origins.derived}
  report.origins=origins;
  profile=fs.mkdtempSync(path.join(os.tmpdir(),'tmar-v2-abqa-'));
  browser=cp.spawn(edge,['--headless=new','--remote-debugging-pipe','--user-data-dir='+profile,
    '--no-first-run','--no-default-browser-check','--disable-extensions','--disable-background-networking',
    '--disable-component-update','--disable-sync','--disable-default-apps','--disable-features=MediaRouter',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','about:blank'],
    {stdio:['ignore','ignore','ignore','pipe','pipe']});
  let buf='';
  browser.stdio[4].setEncoding('utf8');
  browser.stdio[4].on('data',chunk=>{
    buf+=chunk;
    let n;
    while((n=buf.indexOf('\0'))!==-1){
      const piece=buf.slice(0,n);buf=buf.slice(n+1);
      if(piece)receive(JSON.parse(piece));
    }
  });
  report.browser=(await command('Browser.getVersion')).product;
  const {targetId}=await command('Target.createTarget',{url:'about:blank'});
  session=(await command('Target.attachToTarget',{targetId,flatten:true})).sessionId;
  for(const domain of ['Runtime','Page','Network','Log'])await command(domain+'.enable');
  await command('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]});
  await command('Page.addScriptToEvaluateOnNewDocument',{source:'('+sensors.toString()+')()'});
  const cases=probe?[[339,'ref',true,false],[340,'test',true,true],
    [339,'ref',false,true],[340,'test',false,false]]:[[337,'ref',true,false],[340,'test',true,true],
      [339,'ref',false,false],[340,'test',false,false],[337,'ref',false,true]];
  for(const [build,tag,create,mobile] of cases){
    // End the previous page before changing metrics. A resize of the active
    // GIS document can start a legitimate image GET under its old origin.
    if(active){
      await command('Page.navigate',{url:'about:blank'});
      await waitFor('location.href==="about:blank" && document.readyState==="complete"','teardown');
    }
    if(!probe && tag==='ref'&&!create){
      server.stdin.write(String(build)+'\n');
      assert.equal((await next()).selected,build);
    }
    const origin='http://'+origins[tag];
    active=origin+'/gis?v='+build+'-'+report.cases.length;
    const row={build,tag,mobile,operation:create?'seed':'restore',url:active};
    report.cases.push(row);
    await command('Emulation.setDeviceMetricsOverride',{width:mobile?390:1440,height:mobile?844:900,
                                                         deviceScaleFactor:1,mobile});
    const nav=await command('Page.navigate',{url:active});
    assert.ok(!nav.errorText,'navigation '+nav.errorText);
    await waitFor('location.href==='+JSON.stringify(active)+' && document.readyState==="complete" '+
      '&& typeof APP_BUILD_NUM!=="undefined" && APP_BUILD_NUM==='+build+
      ' && typeof tmarGpsIntegration==="object" && !document.body.classList.contains("gis-boot")'+
      ' && document.getElementById("gpsArchiveImport")?.disabled===false','build '+build);
    row.origin=await evaluate('location.origin');
    assert.equal(row.origin,origin);
    row.initial=await evaluate('({offline:state.forceOffline,strict:state.opsecStrict})');
    if(probe){
      assert.equal(row.initial.offline,true,'expected offline on boot');
      assert.equal(await evaluate('document.documentElement.dataset.gisProbe==="lab-only"'),true);
    }
    row.storage=await evaluate('('+storage.toString()+')('+JSON.stringify(tag)+','+create+')');
    for(const [k,v] of Object.entries(row.storage))assert.equal(v,true,'storage '+build+' '+k);
    if(build!==337){
      await evaluate('document.getElementById("btnGpsRecorder").click();true');
      await waitFor(mobile?'document.getElementById("gpsHudOptions").getBoundingClientRect().width>0':
        'document.getElementById("gpsRecorderDialog").open','passive REC');
      row.rec='opened';
    }
    await sleep(250);
    row.sensors=await evaluate('window.__iso');
    assert.deepEqual(row.sensors,{gps:0,heading:0});
    row.policy=await evaluate('window.__policy');
    for(const [s,n] of Object.entries(row.policy))policy[s]=(policy[s]||0)+n;
    row.storageAndSensors='PASS';
  }
  assert.equal(report.requests,cases.length);
  for(const k of ['blocked','errors','exceptions','interceptErrors','foreignResponses'])assert.equal(report[k],0,k);
  report.storageAndSensors='PASS';
  report.result=(Object.keys(policy).length||Object.keys(external).length||Object.keys(errorsBySource).length)?'NETWORK_FINDING':'PASS';
  if(report.result!=='PASS')process.exitCode=2;
}
async function end(proc){
  if(!proc || proc.exitCode!==null || proc.signalCode!==null)return;
  const done=once(proc,'exit');
  await Promise.race([done,sleep(2200)]);
  if(proc.exitCode===null && !proc.signalCode)proc.kill('SIGTERM');
  await Promise.race([done,sleep(2000)]);
  assert.ok(proc.exitCode!==null||proc.signalCode,'lab process still active');
}
(async()=>{
  try {await run()}
  catch(e){report.result='INCOMPLETE';report.diagnostic=e.message.slice(0,200);process.exitCode=1}
  finally {
    try{
      if(server?.stdin.writable)server.stdin.end('close\n');
      if(browser?.stdio[3].writable)browser.stdio[3].end();
      await Promise.all([end(server),end(browser)]);
      if(profile)fs.rmSync(profile,{recursive:true,force:true,maxRetries:4,retryDelay:180});
      report.closed=true;
    }catch(e){report.closed=false;report.result='INCOMPLETE';process.exitCode=1}
    console.log(JSON.stringify(report,null,2));
  }
})();
