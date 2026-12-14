'use strict';
// One 341 package, one virtual /gis URL. Never publish, connect or modify a
// personal profile. All disk writes are below Edge's disposable QA directory.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {sensors,fixtures:{draft,saveArea,area}}=require('./field341.cjs');
exports.sensors=sensors;
const hash=b=>createHash('sha256').update(b).digest('hex');
const oldSha='40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960';
let newSha='d4c3692e985c2f7248d32e9817048249a7c68979715ae29fbf04b0cfb545118b';
const name=route=>route==='/gis'?'coordinate_converter Claude.html':route.slice(1);
let current,authorized,version,guarded=false,experiment=null,erasure=null,labRecovery=null,reserveSha=null;
// Candidate response header for a local recovery experiment only. Same CSP as
// the offline lab in origin.py. No real proxy, production policy or HTML changes.
const recoveryPolicy="default-src 'none'; script-src 'unsafe-inline' blob:; style-src 'unsafe-inline'; "+
  "img-src 'self' data: blob:; font-src data:; worker-src blob:; "+
  "connect-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
function kind(url){
  if(/^https:\/\/fonts\.googleapis\.com(?:\/|$)/.test(url))return 'font';
  if(/^https:\/\/api\.open-meteo\.com(?:\/|$)/.test(url))return 'meteo';
  if(/^https:\/\/[a-d]\.basemaps\.cartocdn\.com(?:\/|$)/.test(url))return 'carto';
  return 'other';
}
exports.denial=(entry,result)=>{
  if(!guarded||entry.level!=='error'||!/Content Security Policy/i.test(entry.text))return false;
  const fetchDenied=entry.source==='javascript'&&entry.text.startsWith('Fetch API cannot load ')&&
    entry.text.includes('Refused to connect because it violates');
  if(entry.source!=='security'&&!fetchDenied)return false;
  const url=entry.text.match(/https:\/\/[^'\s"]+/)?.[0];
  if(kind(url)==='other')return false;
  if(fetchDenied)result.fetchDenials++;else result.policyLogs++;
  return true;
};
function get(root,route){
  assert.ok(authorized.has(route));
  const file=path.join(root,name(route));
  const st=fs.lstatSync(file);
  assert.ok(st.isFile()&&st.nlink===1);
  return fs.readFileSync(file);
}
function put(root,route,bytes){
  const file=path.join(root,name(route));
  fs.mkdirSync(path.dirname(file),{recursive:true,mode:0o700});
  fs.writeFileSync(file,bytes,{flag:'wx',mode:0o600});
}
function check(root,sha){
  for(const [route,digest] of authorized)
    assert.equal(hash(get(root,route)),route==='/gis'?sha:digest);
}
function replace(root,bytes,sha){
  assert.equal(hash(bytes),sha);
  fs.writeFileSync(path.join(root,'next.tmp'),bytes,{flag:'wx',mode:0o600});
  fs.renameSync(path.join(root,'next.tmp'),path.join(root,name('/gis')));
  check(root,sha);
}
const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
exports.respond=async({p,call,fulfilled,result,live,baselineTab=false})=>{
  const {requestId,request,resourceType}=p,u=new URL(request.url);
  const local=u.origin===live&&!u.search&&!u.hash;
  const doc=local&&u.pathname==='/gis'&&resourceType==='Document';
  let body,type;
  if(request.method==='GET'&&local&&authorized.has(u.pathname)&&(doc||u.pathname!=='/gis')){
    const bytes=get(current,u.pathname);
    const pin=doc?(version===337?(reserveSha||oldSha):newSha):authorized.get(u.pathname);
    assert.equal(hash(bytes),pin);
    if(doc)result.documents++;else result.assets++;
    if(doc&&version===337&&labRecovery){
      assert.ok(!guarded&&!experiment&&!erasure&&result.experimental===true);
      body=labRecovery(bytes).toString('base64');
    }else if(doc&&version===343&&erasure){
      assert.ok(['LAB_ONLY_ERASURE_VARIABLE_343','PREP_ONLY_GPS_ROLLBACK_343'].includes(result.scope));
      body=erasure(bytes,result).toString('base64');
    }else if(doc&&experiment){
      assert.equal(version,341);
      assert.equal(hash(bytes),newSha);
      body=experiment(bytes,result).toString('base64');
    }else body=bytes.toString('base64');
    type=doc?'text/html; charset=utf-8':u.pathname.endsWith('.svg')?'image/svg+xml':
      u.pathname.endsWith('.png')?'image/png':'text/plain';
  }else if((guarded||labRecovery||reserveSha)&&!local){
    result.escaped++;
    result.refused++;
    return call('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'});
  }else if((version===337||baselineTab)&&request.method==='GET'&&u.protocol==='https:'){
    // Known baseline startup destinations get local synthetic responses only.
    if(u.hostname==='fonts.googleapis.com'&&u.pathname.startsWith('/css')){
      type='text/css';body='';result.baselineStubs.font++;
    }else if(u.hostname==='api.open-meteo.com'&&u.pathname==='/v1/elevation'){
      type='application/json';body=Buffer.from('{"elevation":[120]}').toString('base64');result.baselineStubs.meteo++;
    }else if(/^[a-d]\.basemaps\.cartocdn\.com$/.test(u.hostname)&&u.pathname.startsWith('/rastertiles/voyager/')){
      type='image/png';body=png;result.baselineStubs.carto++;
    }else if(local&&u.pathname==='/favicon.ico'){
      type='image/png';body=png;result.baselineStubs.favicon++;
    }
  }
  if(!type){
    result.refused++;
    return call('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'});
  }
  fulfilled.add(p.networkId);
  const responseHeaders=[{name:'Content-Type',value:type},{name:'Cache-Control',value:'no-store'},
    {name:'X-Content-Type-Options',value:'nosniff'}];
  if(guarded&&doc)responseHeaders.push({name:'Content-Security-Policy',value:recoveryPolicy},
    {name:'Referrer-Policy',value:'no-referrer'},{name:'X-DNS-Prefetch-Control',value:'off'});
  if(!local)responseHeaders.push({name:'Access-Control-Allow-Origin',value:live});
  return call('Fetch.fulfillRequest',{requestId,responseCode:200,body,responseHeaders});
};
function spatial(mode){
  const coords=[[2,1],[3,2],[4,2]],poly=[[[2,1],[3,1],[3,2],[2,1]]];
  if(mode==='seed'){
    if(state.mapWaypoints.length||state.savedTracks.length||state.gisPolygons.length)throw Error('unclean');
    state.mapWaypoints.push({id:'baseline',lat:1,lon:2,name:'baseline',meta:null});
    const fc={type:'FeatureCollection',features:[
      {type:'Feature',properties:{name:'line'},geometry:{type:'LineString',coordinates:coords}},
      {type:'Feature',properties:{name:'shape'},geometry:{type:'Polygon',coordinates:poly}}]};
    const name='synthetic.geojson',selection={waypoints:false,savedTracks:true,polygons:true};
    const parsed=spatialGeojsonTextToFeatureCollection(JSON.stringify(fc));
    const row=gisImportHubAttachClassify({name},gisImportHubClassifyFeatureCollection(parsed),parsed,name);
    const h={phase:'preview',files:[row],selection};
    if(!gisImportHubPrevalidate(h,selection).ok)throw Error('preflight');
    const added=gisImportHubMutateApply(h,selection);
    if(added.tracks!==1||added.polygons!==1)throw Error('import');
  }else if(mode==='add'){
    state.mapWaypoints.push({id:'after',lat:3,lon:4,name:'after',meta:null});
  }
  if(mode&&!saveStore())throw Error('save');
  const stored=JSON.parse(localStorage.getItem(STORAGE_KEY));
  const wps=items=>items.map(p=>[p.name,p.lat,p.lon]);
  const line=savedTrackToFeatureCollection(state.savedTracks[0]).features[0];
  const face=polygonBuildGeoJson().features[0];
  return {stored:wps(stored.mapWaypoints),active:wps(state.mapWaypoints),
    counts:[state.savedTracks.length,state.gisPolygons.length],
    line:line.geometry.coordinates,shape:face.geometry.coordinates,
    prefs:[stored.settings.forceOffline,stored.settings.opsecStrict,stored.settings.lang]};
}
exports.run=async({fallback,result,live,profile,files,layout,git,source,call,evaluate,delay,stage,tabs,scenario,trial342})=>{
  const reserve=scenario==='--emergency-345'?require('./emergency337.cjs'):null;
  if(reserve){
    assert.equal(trial342.build,345);
    result.emergencySource=reserve.source;
    result.emergencySha256=reserve.sha;
    result.experimental=false;
    result.escaped=0;
  }
  if(trial342)newSha=trial342.sha;
  const baseline=layout.preserve_live.baseline;
  assert.equal(baseline.build,337);assert.equal(baseline.sha256,oldSha);
  result.scope='337 -> 341 -> 337 / same virtual HTTPS origin, local files, synthetic user data';
  result.baseline=baseline.source_commit;
  result.baselineStubs={font:0,meteo:0,carto:0,favicon:0};
  result.releaseAuthorized=false;
  const pass=s=>result.tests.push(s);
  const local=fs.mkdtempSync(path.join(profile,'snapshot-'));
  current=path.join(local,'serving');
  const backup=path.join(local,'private-backup'),pack=path.join(local,'package');
  authorized=new Map(Object.entries({'/gis':newSha,...layout.isolated_test_proposal.asset_sha256}));
  assert.equal(authorized.size,6);assert.equal(files.size,6);
  stage('pinned inputs');
  for(const [route,pin] of authorized){
    const prev=git('show',baseline.source_commit+':'+name(route));
    const next=Buffer.from(files.get(route),'base64');
    assert.equal(hash(prev),route==='/gis'?oldSha:pin);assert.equal(hash(next),pin);
    if(route!=='/gis')assert.ok(prev.equals(next));
    put(current,route,prev);put(pack,route,next);
  }
  check(current,oldSha);check(pack,newSha);pass('both exact HTML files, five byte-identical static resources');
  const read=(fn,mode=null)=>evaluate('('+fn.toString()+')('+JSON.stringify(mode)+')');
  const wait=async fn=>{
    for(let i=0;i<90;i++){if(await fn())return;await delay(110)}
    throw Error('timeout');
  };
  const until=expr=>wait(()=>evaluate(expr));
  const go=async build=>{
    version=build;
    const url=live+'/gis';
    const expected=labRecovery&&build===337?'LAB':build;
    const nav=await call('Page.navigate',{url});
    assert.ok(!nav.errorText);
    await until('location.href==='+JSON.stringify(url)+'&&document.readyState==="complete"&&'+
      'typeof APP_BUILD_NUM!=="undefined"&&APP_BUILD_NUM==='+JSON.stringify(expected)+'&&'+
      '!document.body.classList.contains("gis-boot")&&document.getElementById("gpsArchiveImport")?.disabled===false');
    await delay(550);
    assert.equal(await evaluate(guarded?'isSecureContext && !fieldSignals.started':
      'isSecureContext && !violations && !fieldSignals.started'),true);
    assert.equal(result.refused,0);assert.equal(result.errors,0);
  };
  const leave=async()=>{
    await call('Page.navigate',{url:'about:blank'});
    await until('location.href==="about:blank"&&document.readyState==="complete"');
  };
  await call('Emulation.setDeviceMetricsOverride',{width:1360,height:900,mobile:false,deviceScaleFactor:1});
  if(tabs){
    assert.equal(live,'https://tmar-handover.invalid');
    const trial=trial342||(scenario==='--handover'?require('./handover341.cjs'):require('./writers341.cjs'));
    if(scenario==='--lock-lab')experiment=trial.patch;
    const prepared=scenario==='--gps-rollback-343';
    const restoreTrial=!!reserve||scenario==='--restore-345'||scenario==='--lab-recovery-data'||scenario==='--restore-344'||prepared||scenario==='--restore-343'||scenario==='--erasure-lab-343';
    const allowed=trial342?.build||((restoreTrial||scenario==='--gps-start-343')?343:trial342?342:341);
    if(allowed===345)assert.ok(['--gps-start-345','--restore-345','--emergency-345'].includes(scenario)&&!erasure&&!experiment);
    if(allowed===344)assert.ok(['--gps-start-344','--restore-344','--recovery-net-344','--lab-recovery-data'].includes(scenario)&&!erasure&&!experiment);
    if(scenario==='--erasure-lab-343')erasure=require('./erasure_lab343.cjs');
    if(prepared)erasure=require('./check_reopen343.cjs').fixture(local);
    return trial.run({tabs,result,read,spatial,go,leave,until,scenario,
      call,evaluate,wait,pass,stage,local,source,git,
      enableLabRecovery(){
        assert.ok(scenario==='--lab-recovery-data'&&allowed===344&&version===337&&!guarded);
        assert.ok(!erasure&&!experiment&&!labRecovery);
        const lab=require('./recovery_consent_lab.cjs');
        result.experimental=true;
        result.escaped=0;
        result.labInput=oldSha;
        result.labResponse=lab.labSha;
        labRecovery=bytes=>lab.preview(git,bytes);
      },
      async protectRecovery(){
        assert.ok(scenario==='--recovery-net-344'&&allowed===344&&version===337&&!guarded);
        assert.ok(!erasure&&!experiment);
        guarded=true;
        result.escaped=0;result.policyLogs=0;result.fetchDenials=0;
        result.policySha256=hash(recoveryPolicy);
        await call('Page.addScriptToEvaluateOnNewDocument',{source:
          "window.blockSummary={font:0,meteo:0,carto:0,other:0};"+
          "document.addEventListener('securitypolicyviolation',e=>{"+
          "const k=("+kind.toString()+")(e.blockedURI);"+
          "window.blockSummary[e.disposition==='enforce'?k:'other']++})"});
      },
      switchTo(build){
        assert.ok(build===337||build===allowed);
        if(trial342)version=build;
        if(build===337){
          check(backup,oldSha);
          if(reserve){
            assert.ok(!labRecovery&&!guarded&&!erasure&&!experiment);
            reserveSha=reserve.sha;
            replace(current,reserve.bytes(git),reserveSha);
            check(current,reserveSha);check(backup,oldSha);
          }else replace(current,get(backup,'/gis'),oldSha);
        }else{
          check(current,reserveSha||oldSha);
          reserveSha=null;
          // Reapply only after restoring and checking the original snapshot.
          if(!restoreTrial||!fs.existsSync(backup)){
            for(const route of authorized.keys())put(backup,route,get(current,route));
          }
          check(backup,oldSha);
          replace(current,get(pack,'/gis'),newSha);
        }
      }});
  }
  if(fallback){
    result.scope='341 -> 337 / simulated offline response headers on new document, virtual HTTPS';
    result.escaped=0;result.policyLogs=0;result.fetchDenials=0;
    stage('prepare 341 state');
    for(const route of authorized.keys())put(backup,route,get(current,route));
    check(backup,oldSha);replace(current,get(pack,'/gis'),newSha);
    await go(341);
    const before=await read(spatial,'seed');
    await read(saveArea);await read(area,0);const map=await read(area,1);
    assert.equal(map.status,'complete');
    // Reproduce an old saved preference for online use without enabling
    // any provider in 341 or obtaining location or consent from a real user.
    await evaluate('(()=>{const raw=JSON.parse(localStorage.getItem(STORAGE_KEY));'+
      'raw.settings.forceOffline=false;localStorage.setItem(STORAGE_KEY,JSON.stringify(raw))})()');
    before.prefs[0]=false;
    pass('341 creates synthetic GIS data, prior online preference set in private storage');
    await leave();
    stage('policy on restored HTML');
    replace(current,get(backup,'/gis'),oldSha);
    check(current,oldSha);
    guarded=true;
    await call('Page.addScriptToEvaluateOnNewDocument',{source:
      "window.blockSummary={font:0,meteo:0,carto:0,other:0};"+
      "document.addEventListener('securitypolicyviolation',e=>{"+
      "const k=("+kind.toString()+")(e.blockedURI);"+
      "window.blockSummary[e.disposition==='enforce'?k:'other']++})"});
    await go(337);
    await delay(1100);
    result.blocked=await evaluate('window.blockSummary');
    result.runtimeOnline=await evaluate('isEffectivelyOnline()');
    result.offlineChecked=await evaluate('document.getElementById("chkForceOffline").checked');
    result.onlineIndicator=await evaluate('document.getElementById("netStatus").classList.contains("online")'+
      '&&document.querySelector("#netStatus .net-label").textContent===t("net.online")');
    for(const flag of [result.offlineChecked,result.onlineIndicator,result.runtimeOnline])
      assert.equal(typeof flag,'boolean');
    result.policyMismatch=result.onlineIndicator||result.runtimeOnline||!result.offlineChecked;
    const b=result.blocked;
    assert.equal(b.other,0);assert.ok(b.font>0&&b.meteo>0&&b.carto>0);
    assert.equal(await evaluate('violations'),b.font+b.meteo+b.carto);
    assert.equal(result.escaped,0);assert.equal(result.refused,0);
    assert.deepEqual([result.baselineStubs.font,result.baselineStubs.meteo,result.baselineStubs.carto],[0,0,0]);
    pass('known 337 external resources stopped by policy before the interception fallback');
    stage('read offline GIS');
    assert.deepEqual(await read(spatial),before);assert.deepEqual(await read(area),map);
    assert.equal(await evaluate('!fieldSignals.started'),true);
    assert.equal(result.documents,2);result.finalBuild=337;
    if(result.policyMismatch)result.finding='337 online state inconsistent with recovery CSP';
    pass('same map bytes, area, waypoint, line, polygon and preferences under 337');
    return;
  }
  stage('baseline 337');
  await go(337);
  stage('seed spatial');
  const before=await read(spatial,'seed');
  assert.deepEqual(before.active,[['baseline',1,2]]);assert.deepEqual(before.active,before.stored);
  assert.deepEqual(before.counts,[1,1]);assert.deepEqual(before.line,[[2,1],[3,2],[4,2]]);
  stage('seed offline map');
  await read(saveArea);await read(area,0);const map=await read(area,1);
  assert.equal(map.status,'complete');assert.equal(map.hashes.length,2);
  assert.equal(await read(draft),null);
  pass('337 waypoint, track, polygon, preferences, named area and two PNGs');
  await leave();
  stage('backup');
  for(const route of authorized.keys())put(backup,route,get(current,route));
  check(backup,oldSha);
  pass('separate backup validated for six paths');
  stage('corrupted package');
  const damaged=Buffer.from(get(pack,'/gis'));damaged[0]^=1;
  assert.throws(()=>replace(current,damaged,newSha),assert.AssertionError);
  check(current,oldSha);pass('corrupt update refused before replacement');
  replace(current,get(pack,'/gis'),newSha);
  stage('upgrade 341');
  await go(341);
  await until('state.forceOffline && !internetApiFetchAllowed() && !tileFetchAllowed("osm")');
  assert.deepEqual(await read(spatial),before);assert.deepEqual(await read(area),map);
  pass('341 same URL, offline boot, settings, objects and decoded map bytes preserved');
  stage('341 changes');
  const after=await read(spatial,'add');
  assert.deepEqual(after.active,[['baseline',1,2],['after',3,4]]);
  assert.deepEqual(after.active,after.stored);
  stage('341 synthetic recorder');
  await evaluate('document.getElementById("btnGpsRecorder").click()');
  await until('document.getElementById("gpsRecorderDialog").open && !document.getElementById("gpsStart").disabled');
  await evaluate('document.getElementById("gpsStart").click()');
  stage('341 synthetic start');
  await until('fieldSignals.live===1');
  for(const i of [0,1]){
    stage('341 synthetic fix '+i);
    await evaluate('fieldSignals.emit('+i+')');
    await wait(async()=>(await read(draft))?.points.length===i+1);
  }
  stage('341 synthetic pause');
  await until('!document.getElementById("gpsPause").disabled');
  await evaluate('document.getElementById("gpsPause").click()');
  await wait(async()=>(await read(draft))?.status==='paused');
  const gps=await read(draft);
  assert.deepEqual(gps.points,[1700000000000,1700000090000]);
  assert.equal(await evaluate('!fieldSignals.live && !violations'),true);
  pass('341 adds second waypoint and pauses a two-fix synthetic draft');
  await leave();
  stage('injected failure');
  const fault=new Error('simulated negative final readiness');
  try{
    check(current,newSha);
    throw fault;
  }catch(e){
    if(e!==fault)throw e;
    check(backup,oldSha);
    replace(current,get(backup,'/gis'),oldSha);
  }
  for(const route of authorized.keys())assert.ok(get(backup,route).equals(get(current,route)));
  pass('injected negative check, local recovery of all six byte-exact paths');
  stage('restored 337');
  await go(337);
  stage('restore spatial');
  assert.deepEqual(await read(spatial),after);assert.deepEqual(await read(area),map);
  pass('337 reads old and new waypoints, track, polygon, settings and complete offline area');
  stage('restore journal');
  assert.deepEqual(await read(draft),gps);
  assert.equal(await evaluate('!fieldSignals.started && !violations'),true);
  pass('337 journal retrieves the paused 341 draft, no GPS restart');
  assert.equal(result.documents,3);
  result.finalBuild=337;
};
