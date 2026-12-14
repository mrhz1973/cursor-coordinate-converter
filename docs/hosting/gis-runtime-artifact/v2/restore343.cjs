'use strict';
// Run via browser_qa341.cjs --restore-343. No live address, OS sensor or real profile.
const assert=require('node:assert/strict');
const {fixtures:{draft,saveArea,area}}=require('./field341.cjs');
const {source,sha,pin,sensors}=require('./gps_start343.cjs');
Object.assign(exports,{source,sha,pin,sensors});

exports.run=async({tabs,result,read,spatial,go,leave,call,until,evaluate,wait,pass,stage,switchTo,scenario,candidate})=>{
  const version=candidate?.build||343;
  const exactEmbedded=version===344||version===345;
  if(exactEmbedded)assert.equal(scenario,'--restore-'+version);
  const prepared=exactEmbedded||scenario==='--gps-rollback-343';
  const lab=scenario==='--gps-rollback-343'||scenario==='--erasure-lab-343';
  const embedded=lab||exactEmbedded;
  result.scope='337 -> '+version+' -> 337 -> '+version+', exact files, same virtual HTTPS URL, one temporary profile';
  if(lab){
    result.scope=prepared?'PREP_ONLY_GPS_ROLLBACK_343':'LAB_ONLY_ERASURE_VARIABLE_343';
    result.inputSha256=sha;
  }else result.sha256=candidate?.sha||sha;
  result.physicalDevice=false;
  const findings=result.holds=[];
  const standalone='localStorage.getItem("coordconv_gps_start_v1")';
  const key=prepared?'gpsReopen':'gpsReopenLab';
  const anchor=embedded?'(JSON.stringify(loadStore()?.'+key+')??'+standalone+')':standalone;
  const check=async expr=>assert.equal(await evaluate(expr),true,expr);
  const step=async(label,body)=>{
    stage(label);await body();assert.equal(result.errors,0);assert.equal(result.refused,0);pass(label);
  };
  const quiet=()=>check('!fieldSignals.started&&!fieldSignals.once&&!fieldSignals.live&&!violations');
  const launch=async build=>{
    tabs.mark(build);
    await call('Emulation.setDeviceMetricsOverride',{width:1360,height:900,mobile:false,deviceScaleFactor:1});
    const stubs={...result.baselineStubs};
    await go(build);
    if(build===337&&version===345){
      // Let the original network-enabled page finish its synthetic startup work.
      await evaluate('document.fonts.ready.then(()=>true)');
      await new Promise(resolve=>setTimeout(resolve,1250));
    }
    if(build===version){
      await until('gisProfile.writable()&&!!document.querySelector("#miniMap .tile-marker")');
      await check('state.forceOffline&&!internetApiFetchAllowed()&&!tileFetchAllowed("osm")&&!isEffectivelyOnline()');
      assert.deepEqual(result.baselineStubs,stubs);
      assert.equal(await evaluate('document.documentElement.dataset.gisLab==="erasure"'),lab&&!prepared);
      if(prepared)await check('typeof gisGpsStart.forStore==="function"');
    }
    await quiet();
  };
  const change=async build=>{
    await leave();
    switchTo(build);
    await tabs.restart();
    await launch(build);
  };
  let before,map,updated,rec,point;
  const verify=async data=>{
    assert.deepEqual(await read(spatial),data);
    assert.deepEqual(await read(area),map);
    assert.deepEqual(await read(draft),rec);
    await quiet();
  };
  await step('337 creates spatial objects and two offline tiles',async()=>{
    await launch(337);
    await evaluate('state.forceOffline=false; state.opsecStrict=false');
    before=await read(spatial,'seed');
    assert.deepEqual(before.prefs.slice(0,2),[false,false]);
    assert.deepEqual(before.stored,[['baseline',1,2]]);
    assert.deepEqual(before.counts,[1,1]);
    assert.deepEqual(before.line,[[2,1],[3,2],[4,2]]);
    await read(saveArea);await read(area,0);map=await read(area,1);
    assert.equal(map.status,'complete');assert.equal(map.hashes.length,2);
    rec=await read(draft);assert.equal(rec,null);
    assert.equal(await evaluate(anchor),null);
  });
  await step(version+' cold start reads 337 data offline while preserving saved preference',async()=>{
    await change(version);
    await verify(before);
    await check('!state._savedForceOffline');
    assert.equal(await evaluate(anchor),null);
  });
  await step(version+' adds a waypoint and pauses a two-sample recording',async()=>{
    updated=await read(spatial,'add');
    assert.deepEqual(updated.active,[['baseline',1,2],['after',3,4]]);
    assert.deepEqual(updated.stored,updated.active);
    assert.deepEqual(updated.prefs,before.prefs);
    stage('desktop recorder open');
    await evaluate('document.getElementById("btnGpsRecorder").click()');
    await until('document.getElementById("gpsRecorderDialog").open&&!document.getElementById("gpsStart").disabled');
    await evaluate('document.getElementById("gpsStart").click()');
    stage('recorder starts with explicit control');
    await until('fieldSignals.live');
    for(const [index,ts] of [1700000000000,1700000090000].entries()){
      stage('journal sample '+index);
      await evaluate('fieldSignals.fix(0,'+(-1.25-index/100)+','+ts+',2,true)');
      await wait(async()=>(await read(draft))?.points.length===index+1);
    }
    stage('pause recorded journal');
    await until('!document.getElementById("gpsPause").disabled');
    await evaluate('document.getElementById("gpsPause").click()');
    await wait(async()=>(await read(draft))?.status==='paused');
    rec=await read(draft);
    assert.deepEqual(rec.points,[1700000000000,1700000090000]);
    await check('!fieldSignals.live&&!violations');
    point=await evaluate(anchor);
    assert.deepEqual(JSON.parse(point),{lat:0,lon:-1.26,ts:1700000090000});
    if(embedded){
      assert.equal(await evaluate(standalone),null);
      await check('saveStore()&&!JSON.stringify(getSessionExportObject()).includes("gpsReopen")');
      await leave();await tabs.restart();await launch(version);await verify(updated);
      assert.equal(await evaluate(anchor),point);
      await check('state.viewCenter.lat===0&&state.viewCenter.lon===-1.26');
      pass('Stored point works across a normal save and restart, separate key has no coordinates');
    }
  });
  await step('Restored 337 reads both waypoints, track, polygon, paused journal, preferences and map bytes',async()=>{
    await change(337);
    await verify(updated);
    result.anchorAt337Boot=(await evaluate(anchor))===point;
    if(!embedded)assert.ok(result.anchorAt337Boot);
    if(prepared){
      assert.equal(await evaluate(anchor),null);
      assert.equal(await evaluate(standalone),null);
      assert.equal(result.anchorAt337Boot,false);
    }
    await check('typeof GPS_START_KEY==="undefined"');
    if(result.baselineStubs.font||result.baselineStubs.carto||result.baselineStubs.meteo)
      findings.push('337 implicit requests intercepted by local fixtures');
  });
  await step('Measure how a 337 save and history clear treat the unknown GPS key',async()=>{
    if(!embedded)await check('saveStore()');
    if(!embedded)assert.equal(await evaluate(anchor),point);
    await evaluate('clearHistory()');
    await verify(updated);
    result.anchorAfter337HistoryClear=(await evaluate(anchor))===point;
  });
  await step('Reapplied '+version+' reads the same data without restarting GPS or network',async()=>{
    await change(version);
    await verify(updated);
    if(result.anchorAfter337HistoryClear){
      assert.equal(await evaluate(anchor),point);
      await check('state.viewCenter.lat===0&&state.viewCenter.lon===-1.26');
      findings.push('Clearing history in 337 leaves the newer local GPS point available on reapply');
    }else assert.equal(await evaluate(anchor),null);
  });
  await step(version+' history clear removes the point, GIS data remain after another cold start',async()=>{
    await evaluate('clearHistory()');
    assert.equal(await evaluate(anchor),null);
    await leave();await tabs.restart();await launch(version);
    assert.equal(await evaluate(anchor),null);
    await check('state.viewCenter.lat===44.1027&&state.viewCenter.lon===9.8236');
    await verify(updated);
  });
  if(prepared){
    await require('./check_reopen343.cjs').extra({result,version,evaluate,step,check,anchor,standalone,
      change,launch,leave,tabs,verify:()=>verify(updated)});
  }
  await step('Planned rollback with GPS memory disabled in '+version+' keeps the point absent and vectors intact',async()=>{
    await evaluate('document.getElementById("btnGisMapMyLocation").click();fieldSignals.fix(3.5,0,1700000100000)');
    assert.equal(JSON.parse(await evaluate(anchor)).lat,3.5);
    await evaluate('document.getElementById("gpsStartToggle").click()');
    assert.equal(await evaluate(anchor),'off');
    await change(337);await verify(updated);
    assert.equal(await evaluate(anchor),'off');
    await change(version);await verify(updated);
    assert.equal(await evaluate(anchor),'off');
    await check('!document.getElementById("gpsStartToggle").checked&&state.viewCenter.lat===44.1027');
  });
  await step('Measure a full 337 reset after an unplanned rollback, in this disposable profile only',async()=>{
    await evaluate('document.getElementById("gpsStartToggle").click();'+
      'document.getElementById("btnGisMapMyLocation").click();fieldSignals.fix(-2.5,0,1700000200000)');
    const last=await evaluate(anchor);
    assert.deepEqual(JSON.parse(last),{lat:-2.5,lon:0,ts:1700000200000});
    await change(337);
    await check('location.origin==="https://tmar-handover.invalid"&&APP_BUILD_NUM===337&&state.mapWaypoints.length===2');
    const count=result.documents;
    await evaluate('openAppFullResetDialog();document.getElementById("appFullResetConfirmInput").value="CANCELLA";'+
      'void performAppFullLocalReset()');
    await wait(async()=>result.documents===count+1);
    await until('document.readyState==="complete"&&typeof APP_BUILD_NUM!=="undefined"&&APP_BUILD_NUM===337&&'+
      '!document.body.classList.contains("gis-boot")&&document.getElementById("gpsArchiveImport")?.disabled===false');
    await check('!state.mapWaypoints.length&&!state.savedTracks.length&&!state.gisPolygons.length');
    assert.equal(await read(draft),null);
    result.anchorAfter337FullReset=(await evaluate(anchor))===last;
    await change(version);
    await check('!state.mapWaypoints.length&&!state.savedTracks.length&&!state.gisPolygons.length');
    if(result.anchorAfter337FullReset){
      assert.equal(await evaluate(anchor),last);
      await check('state.viewCenter.lat===-2.5&&state.viewCenter.lon===0');
      findings.push('Full reset in 337 leaves the last GPS point visible when the newer build returns');
    }else assert.equal(await evaluate(anchor),null);
  });
  if(embedded){
    assert.equal(result.anchorAfter337FullReset,false);
    assert.equal(result.anchorAfter337HistoryClear,false);
    if(exactEmbedded)result.erasure='PASS_SCOPED';else result.erasureLab='PASS_SCOPED';
  }
  assert.equal(result.documents,prepared?11+result.extraDocuments:lab?11:10);
  result.dataRoundTrip='PASS_SCOPED';
  result.finalBuild=version;
  if(findings.length)result.finding=findings.join(' / ');
};
