'use strict';
// --recovery-net-344 MODE. One disposable Edge profile per run. The 337 response
// alone has offline headers. Only seed synthetic data in 344, never edit 337.
const assert=require('node:assert/strict');
const {fixtures:{saveArea,area}}=require('./field341.cjs');
const candidate=require('./release344.cjs');
const mode=process.argv[3];
assert.ok(process.argv.length===4&&['new-337','new-344','offline','online','strict'].includes(mode));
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

exports.run=async({scenario,tabs,go,leave,switchTo,protectRecovery,stage,pass,read,spatial,
                   evaluate,until,call,result})=>{
  assert.equal(scenario,'--recovery-net-344');
  assert.equal(result.source,candidate.source);
  result.scope='Exact 344 and 337, synthetic settings, offline recovery headers only, virtual HTTPS';
  result.mode=mode;result.sha256=candidate.sha;result.physicalDevice=false;
  const settle=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const stop=async()=>{await leave();await tabs.restart()};
  const load344=async()=>{
    tabs.mark(344);
    await go(344);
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
  let before,map;
  stage('exact candidate and backup');switchTo(344);
  if(mode!=='new-337'){
    stage('seed disposable '+mode+' profile');
    await load344();
    if(mode!=='new-344'){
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
    assert.equal(before.prefs[0],mode==='offline'||mode==='new-344');
    if(mode!=='new-344')assert.equal(before.prefs[1],mode==='strict');
    await stop();
    stage('normal cold 344 start and save before rollback');
    await load344();
    assert.deepEqual(await read(spatial),before);
    assert.deepEqual(await read(area),map);
    const changed=await read(spatial,'add');
    assert.deepEqual(changed.prefs,before.prefs);before=changed;
    assert.deepEqual(before.counts,[1,1]);assert.equal(before.stored.length,2);
    result.prior=before.prefs.slice(0,2);
    clean();pass('344 offline at cold start and preference preserved on ordinary save');
    await stop();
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
  if(mode==='new-344'){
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
