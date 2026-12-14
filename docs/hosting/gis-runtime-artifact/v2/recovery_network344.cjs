'use strict';
// Disposable profiles. --recovery-net-344 tests unaltered 337 under offline headers.
// --lab-recovery-data tests an in-memory LAB document without these headers.
const assert=require('node:assert/strict');
const {fixtures:{saveArea,area,draft}}=require('./field341.cjs');
const emergency=process.argv[2]==='--emergency-345';
const candidate=emergency?require('./release345.cjs'):require('./release344.cjs');
const version=candidate.build;
const originMode='new-'+version;
const mode=process.argv[3];
assert.ok(process.argv.length===4&&['new-337',originMode,'offline','online','strict'].includes(mode));
Object.assign(exports,candidate);

function snapshot(){
  const badge=document.getElementById('netStatus'),label=badge.querySelector('.net-label');
  const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null')?.settings;
  return {browserOnline:navigator.onLine,stored:saved?.forceOffline??null,strict:state.opsecStrict,
    online:isEffectivelyOnline(),checked:document.getElementById('chkForceOffline').checked,
    badgeOnline:badge.classList.contains('online')&&label.textContent===t('net.online'),
    badgeForced:badge.classList.contains('forced')&&label.textContent===t('net.forced'),
    sensorCalls:fieldSignals.started+fieldSignals.once,blocked:{...window.blockSummary},
    violations:window.violations};
}
async function click(selector,read,call){
  const pos=await read(function(sel){
    const el=document.querySelector(sel);
    el.scrollIntoView({block:'center',behavior:'instant'});
    const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
    if(!r.width||!r.height||!el.contains(document.elementFromPoint(x,y)))throw Error('not clickable');
    return {x,y};
  },selector);
  for(const type of ['mousePressed','mouseReleased'])
    await call('Input.dispatchMouseEvent',{...pos,type,button:'left',clickCount:1});
}

exports.run=async({scenario,tabs,go,leave,switchTo,protectRecovery,enableLabRecovery,stage,pass,read,spatial,wait,
                   evaluate,until,call,result})=>{
  const lab=scenario==='--lab-recovery-data'||emergency;
  const restored=emergency?'337E':'LAB';
  assert.ok(lab||scenario==='--recovery-net-344');
  assert.equal(result.source,candidate.source);
  if(emergency)assert.equal(scenario,'--emergency-345');
  result.scope=emergency?'Exact 345 and exact 337E, same URL, intercepted local responses only':lab?'LAB_ONLY data recovery, exact 344 and experimental in-memory document, virtual HTTPS':
    'Exact 344 and 337, synthetic settings, offline recovery headers only, virtual HTTPS';
  result.mode=mode;result.sha256=candidate.sha;result.physicalDevice=false;
  const settle=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const stop=async()=>{
    await leave();await tabs.restart();
    if(lab)await call('Emulation.setDeviceMetricsOverride',{width:1360,height:900,mobile:false,deviceScaleFactor:1});
  };
  const loadCandidate=async()=>{
    tabs.mark(version);
    await go(version);
    await until('gisProfile.writable()&&!!document.querySelector("#miniMap .tile-marker")');
    assert.equal(await evaluate('state.forceOffline&&!isEffectivelyOnline()&&!fieldSignals.once&&!violations'),true);
  };
  const clean=()=>{
    assert.equal(result.refused,0);assert.equal(result.errors,0);
    assert.equal(result.baselineStubs.font+result.baselineStubs.carto+result.baselineStubs.meteo,0);
  };
  const inspect=async()=>{
    await settle(1100);
    const v=await read(snapshot),b=v.blocked;
    assert.ok(v.browserOnline&&v.sensorCalls===0&&b.font>0&&b.other===0);
    assert.equal(v.violations,b.font+b.meteo+b.carto);
    assert.equal(result.escaped,0);clean();
    v.coherent=!v.online&&v.checked&&!v.badgeOnline&&v.badgeForced;
    return v;
  };
  let before,map,rec;
  stage('exact candidate and backup');switchTo(version);
  if(mode!=='new-337'){
    stage('seed disposable '+mode+' profile');
    await loadCandidate();
    if(mode!==originMode){
      // Only synthesize prior choices. The next process must read them unaided.
      await read(function(prefs){
        state._savedForceOffline=prefs.offline;
        state.opsecStrict=prefs.strict;
        return true;
      },{offline:mode==='offline',strict:mode==='strict'});
    }
    before=await read(spatial,'seed');
    await read(saveArea);await read(area,0);map=await read(area,1);
    assert.equal(map.status,'complete');assert.equal(map.hashes.length,2);
    assert.equal(before.prefs[0],mode==='offline'||mode===originMode);
    if(mode!==originMode)assert.equal(before.prefs[1],mode==='strict');
    await stop();
    stage(`normal cold ${version} start and save before rollback`);
    await loadCandidate();
    assert.deepEqual(await read(spatial),before);
    assert.deepEqual(await read(area),map);
    const changed=await read(spatial,'add');
    assert.deepEqual(changed.prefs,before.prefs);before=changed;
    assert.deepEqual(before.counts,[1,1]);assert.equal(before.stored.length,2);
    result.prior=before.prefs.slice(0,2);
    if(lab){
      stage(`synthetic GPS session on exact ${version}`);
      await evaluate('document.getElementById("btnGpsRecorder").click()');
      await until('document.getElementById("gpsRecorderDialog").open&&!document.getElementById("gpsStart").disabled');
      stage('recorder start');
      await evaluate('document.getElementById("gpsStart").click()');
      await until('fieldSignals.live');
      for(const [i,t] of [1700000000000,1700000090000].entries()){
        stage('synthetic GPS sample '+i);
        await evaluate('fieldSignals.fix(0,'+(-1.25-i/100)+','+t+',2,true)');
        await wait(async()=>(await read(draft))?.points.length===i+1);
      }
      stage('GPS pause');
      await until('!document.getElementById("gpsPause").disabled');
      await evaluate('document.getElementById("gpsPause").click()');
      await wait(async()=>(await read(draft))?.status==='paused');
      rec=await read(draft);
      assert.deepEqual(rec.points,[1700000000000,1700000090000]);
      assert.equal(await evaluate('!fieldSignals.live&&loadStore().gpsReopen?.lon===-1.26'),true);
      pass(`paused two-sample journal and reopening point present on ${version}`);
    }
    clean();pass(`${version} offline at cold start and preference preserved on ordinary save`);
    await stop();
  }
  if(lab){
    stage(`${restored} response, no offline header or external stub`);
    switchTo(337);tabs.mark(337);if(!emergency)enableLabRecovery();
    await go(337);
    await settle(1100);
    const state=result.atBoot=await read(snapshot);
    const label=emergency?'APP_BUILD_NUM===337&&APP_BUILD_ID==="GIS-EMERGENCY-337E"&&':
      'APP_BUILD_NUM==="LAB"&&APP_BUILD_ID==="GIS-LAB-RECOVERY-ONLY"&&';
    assert.equal(await evaluate(label+
      'state.forceOffline&&!internetApiFetchAllowed()&&!tileFetchAllowed("osm")'),true);
    assert.ok(state.browserOnline&&state.checked&&state.badgeForced&&!state.online&&!state.badgeOnline);
    assert.equal(state.sensorCalls+state.violations+result.escaped,0);
    clean();
    pass(`${restored} cold start offline, indicator aligned, no provider calls, automatic GPS or CSP denials`);
    if(before){
      const intact=async()=>{
        assert.deepEqual(await read(spatial),before);assert.deepEqual(await read(area),map);
        assert.deepEqual(await read(draft),rec);
        assert.equal(await evaluate('!loadStore()?.gpsReopen&&!localStorage.getItem("coordconv_gps_start_v1")'),true);
        assert.equal(await evaluate('!fieldSignals.started&&!fieldSignals.once&&!violations&&!isEffectivelyOnline()'),true);
        clean();
      };
      stage(`${restored} data and GPS erasure`);
      assert.equal(state.stored,before.prefs[0]);assert.equal(state.strict,before.prefs[1]);
      await intact();
      pass(`${restored} retains vectors, settings, two offline PNGs and paused journal, forgets only the launch point`);
      stage(`return from ${restored} to exact ${version}`);
      await stop();switchTo(version);await loadCandidate();
      await intact();
      pass(`exact ${version} after ${restored}, no point resurrection, no data change, no implicit provider or sensor call`);
    }
    assert.equal(result.documents,before?4:1);
    assert.equal(result.escaped,0);clean();
    result.finalDocument=before?version:restored;
    result.recoveryAuthorized=false;
    return;
  }
  stage('337 exact backup, protected document');
  switchTo(337);tabs.mark(337);
  await protectRecovery();
  await go(337);
  result.atBoot=await inspect();
  pass('no sensor calls or provider requests reaching the second guard');
  if(before){
    assert.deepEqual(await read(spatial),before);assert.deepEqual(await read(area),map);
    assert.equal(result.atBoot.stored,before.prefs[0]);assert.equal(result.atBoot.strict,before.prefs[1]);
    pass('two waypoints, line, polygon, preferences and two offline PNGs preserved');
  }else pass('first arrival on restored 337, empty disposable profile');
  if(mode===originMode){
    stage('trusted 337 network badge under offline response headers');
    const toggle=async()=>{
      if(await evaluate('document.getElementById("headerSettingsMenu").hidden'))
        await click('#btnHeaderSettings',read,call);
      await settle(200);
      await click('#netStatus',read,call);
    };
    await toggle();await until('!state.forceOffline');
    result.afterToggle=await inspect();
    await toggle();await until('state.forceOffline');
    result.afterRevocation=await inspect();
    assert.deepEqual(await read(spatial),before);assert.deepEqual(await read(area),map);
    pass('trusted 337 badge toggled and reverted on the disposable profile');
  }
  assert.equal(result.documents,before?3:1);
  assert.equal(result.escaped,0);clean();
  result.finalBuild=337;result.recoveryAuthorized=false;
  const mismatch=['atBoot','afterToggle','afterRevocation'].filter(k=>result[k]&&!result[k].coherent);
  result.mismatch=mismatch;
  if(mismatch.length)result.finding='337 policy mismatch at '+mismatch.join(', ');
};
